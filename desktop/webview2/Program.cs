using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Net;
using System.Net.Http;
using System.Net.Sockets;
using System.Runtime.InteropServices;
using System.Threading;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace MiraveDesktop;

internal static class Program
{
    private static Process? _serverProcess;
    private static Mutex? _singleInstanceMutex;

    [DllImport("dwmapi.dll", PreserveSig = true)]
    private static extern int DwmSetWindowAttribute(IntPtr hwnd, int attr, ref int attrValue, int attrSize);

    [STAThread]
    private static void Main()
    {
        _singleInstanceMutex = new Mutex(true, "MiraveMusicDesktopSingleInstance", out bool createdNew);
        if (!createdNew)
        {
            return;
        }

        ApplicationConfiguration.Initialize();
        Application.ApplicationExit += (_, _) => StopBackend();

        try
        {
            var appDir = AppContext.BaseDirectory;
            int port = GetAvailablePort(3000);
            StartBackend(appDir, port);

            using var form = new MiraveForm(appDir, port);
            Application.Run(form);
        }
        catch (Exception ex)
        {
            MessageBox.Show(
                $"Gagal menjalankan Mirave Music:\n{ex.Message}",
                "Mirave Music",
                MessageBoxButtons.OK,
                MessageBoxIcon.Error
            );
        }
        finally
        {
            StopBackend();
            _singleInstanceMutex?.ReleaseMutex();
            _singleInstanceMutex?.Dispose();
        }
    }

    private static int GetAvailablePort(int preferredPort)
    {
        try
        {
            using var listener = new TcpListener(IPAddress.Loopback, preferredPort);
            listener.Start();
            return ((IPEndPoint)listener.LocalEndpoint).Port;
        }
        catch
        {
            using var fallback = new TcpListener(IPAddress.Loopback, 0);
            fallback.Start();
            return ((IPEndPoint)fallback.LocalEndpoint).Port;
        }
    }

    private static void StartBackend(string appDir, int port)
    {
        var bundledNode = Path.Combine(appDir, "node.exe");
        var nodeExe = File.Exists(bundledNode) ? bundledNode : "node";
        var serverJs = File.Exists(Path.Combine(appDir, "server.js"))
            ? Path.Combine(appDir, "server.js")
            : Path.GetFullPath(Path.Combine(appDir, "..", "..", "server.js"));

        var workDir = Path.GetDirectoryName(serverJs) ?? appDir;

        var psi = new ProcessStartInfo
        {
            FileName = nodeExe,
            Arguments = $"--max-old-space-size=36 --optimize-for-size \"{serverJs}\"",
            WorkingDirectory = workDir,
            UseShellExecute = false,
            CreateNoWindow = true,
            RedirectStandardOutput = false,
            RedirectStandardError = false
        };
        psi.Environment["MIRAVE_EMBEDDED"] = "1";
        psi.Environment["MIRAVE_AUTO_START"] = "1";
        psi.Environment["NO_OPEN"] = "1";
        psi.Environment["PORT"] = port.ToString();

        _serverProcess = Process.Start(psi)
            ?? throw new InvalidOperationException("Tidak dapat menjalankan server Node.js.");

        WaitForServerReady(port).GetAwaiter().GetResult();
    }

    private static async Task WaitForServerReady(int port)
    {
        using var http = new HttpClient { Timeout = TimeSpan.FromMilliseconds(500) };
        var url = $"http://127.0.0.1:{port}/healthz";
        for (int i = 0; i < 40; i++)
        {
            if (_serverProcess is { HasExited: true })
            {
                throw new InvalidOperationException($"Server berhenti lebih awal (exit code {_serverProcess.ExitCode}).");
            }
            try
            {
                using var res = await http.GetAsync(url);
                if (res.IsSuccessStatusCode) return;
            }
            catch
            {
                // Wait for server startup
            }
            await Task.Delay(150);
        }
    }

    private static void StopBackend()
    {
        try
        {
            if (_serverProcess is { HasExited: false })
            {
                _serverProcess.Kill(entireProcessTree: true);
                _serverProcess.WaitForExit(1500);
            }
        }
        catch
        {
            // Ignore cleanup errors
        }
        finally
        {
            _serverProcess?.Dispose();
            _serverProcess = null;
        }
    }

    private sealed class MiraveForm : Form
    {
        private readonly WebView2 _webView;
        private readonly int _port;

        public MiraveForm(string appDir, int port)
        {
            _port = port;
            Text = "Mirave Music";
            Width = 1280;
            Height = 820;
            MinimumSize = new Size(920, 620);
            StartPosition = FormStartPosition.CenterScreen;
            BackColor = Color.FromArgb(7, 8, 13);

            var icoPath = Path.Combine(appDir, "app.ico");
            if (File.Exists(icoPath))
            {
                Icon = new Icon(icoPath);
            }

            // Enable dark title bar on Windows 10/11
            int useDarkMode = 1;
            DwmSetWindowAttribute(Handle, 20, ref useDarkMode, sizeof(int));

            _webView = new WebView2
            {
                Dock = DockStyle.Fill,
                DefaultBackgroundColor = Color.FromArgb(7, 8, 13)
            };
            Controls.Add(_webView);

            Load += async (_, _) => await InitWebViewAsync();
        }

        private async Task InitWebViewAsync()
        {
            var userDataDir = Path.Combine(
                Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                "MiraveMusic",
                "WebView2"
            );
            var options = new CoreWebView2EnvironmentOptions(
                "--disk-cache-size=2097152 --media-cache-size=2097152 --disable-background-networking"
            );
            var env = await CoreWebView2Environment.CreateAsync(null, userDataDir, options);
            await _webView.EnsureCoreWebView2Async(env);

            var settings = _webView.CoreWebView2.Settings;
            settings.AreDevToolsEnabled = false;
            settings.IsStatusBarEnabled = false;
            settings.AreBrowserAcceleratorKeysEnabled = true;

            _webView.CoreWebView2.NewWindowRequested += (_, e) =>
            {
                if (!e.Uri.StartsWith($"http://127.0.0.1:{_port}") &&
                    !e.Uri.StartsWith($"http://localhost:{_port}"))
                {
                    e.Handled = true;
                    Process.Start(new ProcessStartInfo(e.Uri) { UseShellExecute = true });
                }
            };

            _webView.Source = new Uri($"http://127.0.0.1:{_port}");
        }
    }
}
