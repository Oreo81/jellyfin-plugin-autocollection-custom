using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Reflection;
using System.Runtime.Loader;
using System.Text.Json.Serialization;
using System.Text.RegularExpressions;
using System.Threading;
using System.Threading.Tasks;
using MediaBrowser.Model.Tasks;
using Microsoft.Extensions.Logging;
using Newtonsoft.Json.Linq;

namespace Jellyfin.Plugin.AutoCollections.HomeTab
{
    /// <summary>
    /// At server start, asks the File Transformation plugin to add the Collections tab script
    /// to jellyfin-web's index.html. Whether the tab shows is decided in the browser, from
    /// GET /AutoCollections/HomeTab, so changing the setting needs no restart.
    /// </summary>
    public class HomeTabInjector : IScheduledTask
    {
        private const string TransformationId = "6f2b7c1e-3d4a-4f5b-9c8d-1a2b3c4d5e6f";

        private readonly ILogger<HomeTabInjector> _logger;

        /// <summary>
        /// Initializes a new instance of the <see cref="HomeTabInjector"/> class.
        /// </summary>
        /// <param name="logger">The logger.</param>
        public HomeTabInjector(ILogger<HomeTabInjector> logger)
        {
            _logger = logger;
        }

        /// <inheritdoc />
        public string Name => "Auto Collections home tab";

        /// <inheritdoc />
        public string Key => "AutoCollectionsHomeTab";

        /// <inheritdoc />
        public string Description => "Adds the Collections tab script to the web client (needs File Transformation).";

        /// <inheritdoc />
        public string Category => "Auto Collections";

        /// <inheritdoc />
        public Task ExecuteAsync(IProgress<double> progress, CancellationToken cancellationToken)
        {
            var fileTransformation = AssemblyLoadContext.All
                .SelectMany(context => context.Assemblies)
                .FirstOrDefault(assembly => assembly.FullName?.Contains(".FileTransformation", StringComparison.Ordinal) ?? false);
            var register = fileTransformation?
                .GetType("Jellyfin.Plugin.FileTransformation.PluginInterface")?
                .GetMethod("RegisterTransformation");

            if (register == null)
            {
                _logger.LogWarning("Auto Collections: the File Transformation plugin is not installed, so the home page Collections tab is unavailable");
                return Task.CompletedTask;
            }

            var payload = new JObject
            {
                { "id", TransformationId },
                { "fileNamePattern", "index.html" },
                { "callbackAssembly", GetType().Assembly.FullName },
                { "callbackClass", typeof(HomeTabPatches).FullName },
                { "callbackMethod", nameof(HomeTabPatches.IndexHtml) }
            };
            register.Invoke(null, new object[] { payload });
            _logger.LogInformation("Auto Collections: home page Collections tab registered with File Transformation");
            return Task.CompletedTask;
        }

        /// <inheritdoc />
        public IEnumerable<TaskTriggerInfo> GetDefaultTriggers()
        {
            yield return new TaskTriggerInfo { Type = TaskTriggerInfoType.StartupTrigger };
        }
    }

    /// <summary>
    /// The body File Transformation sends to the callback.
    /// </summary>
    public class PatchRequestPayload
    {
        /// <summary>Gets or sets the file contents.</summary>
        [JsonPropertyName("contents")]
        public string Contents { get; set; }
    }

    /// <summary>
    /// File Transformation callbacks.
    /// </summary>
    public static class HomeTabPatches
    {
        /// <summary>
        /// Adds the tab script at the end of index.html.
        /// </summary>
        /// <param name="payload">The original file.</param>
        /// <returns>The patched file.</returns>
        public static string IndexHtml(PatchRequestPayload payload)
        {
            var contents = payload?.Contents ?? string.Empty;
            if (contents.Contains("autoCollectionsHomeTab", StringComparison.Ordinal))
            {
                return contents;
            }

            using var stream = typeof(HomeTabPatches).Assembly
                .GetManifestResourceStream("Jellyfin.Plugin.AutoCollections.Inject.homeTab.js");
            if (stream == null)
            {
                return contents;
            }

            using var reader = new StreamReader(stream);
            var script = "<script defer>" + reader.ReadToEnd() + "</script>";

            // A MatchEvaluator keeps "$" in the script from being read as a substitution.
            return Regex.Replace(contents, "</body>", _ => script + "</body>");
        }
    }
}
