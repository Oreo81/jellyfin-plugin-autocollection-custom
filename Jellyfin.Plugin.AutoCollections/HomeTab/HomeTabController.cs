using System.Net.Mime;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Jellyfin.Plugin.AutoCollections.HomeTab
{
    /// <summary>
    /// Settings of the home page Collections tab. Kept apart from AutoCollectionsController,
    /// whose endpoints are admin-only: every signed-in user's web client reads this one.
    /// </summary>
    [ApiController]
    [Authorize]
    [Route("AutoCollections/HomeTab")]
    [Produces(MediaTypeNames.Application.Json)]
    public class HomeTabController : ControllerBase
    {
        /// <summary>
        /// Gets whether the tab is shown and its label.
        /// </summary>
        /// <returns>The tab settings.</returns>
        [HttpGet]
        public ActionResult<HomeTabSettings> Get()
        {
            var config = Plugin.Instance?.Configuration;
            return new HomeTabSettings
            {
                Enabled = config?.ShowHomeTab ?? false,
                Title = string.IsNullOrWhiteSpace(config?.HomeTabTitle) ? "Collections" : config.HomeTabTitle.Trim(),
                ShowInMyMedia = config?.ShowInMyMedia ?? true
            };
        }
    }

    /// <summary>
    /// What the web client needs to draw the tab.
    /// </summary>
    public class HomeTabSettings
    {
        /// <summary>Gets or sets a value indicating whether the tab is shown.</summary>
        public bool Enabled { get; set; }

        /// <summary>Gets or sets the tab label.</summary>
        public string Title { get; set; } = "Collections";

        /// <summary>Gets or sets a value indicating whether the Collections library stays in My media.</summary>
        public bool ShowInMyMedia { get; set; } = true;
    }
}
