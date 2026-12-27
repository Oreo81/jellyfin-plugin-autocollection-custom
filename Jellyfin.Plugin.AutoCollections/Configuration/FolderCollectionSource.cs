using System.Collections.Generic;

namespace Jellyfin.Plugin.AutoCollections.Configuration
{
    /// <summary>
    /// A folder whose ticked sub-folders each become a collection: with Path
    /// "F:\4 - UNIVERS ANIME" and the sub-folders "Evangelion" and "Leijiverse" ticked, you get
    /// the collections "Evangelion" and "Leijiverse", each holding every movie and series stored
    /// under that folder, however deep.
    /// </summary>
    public class FolderCollectionSource
    {
        /// <summary>Gets or sets the folder to read, as the server sees it.</summary>
        public string Path { get; set; } = string.Empty;

        /// <summary>Gets or sets text put before each folder name to form the collection name.</summary>
        public string NamePrefix { get; set; } = string.Empty;

        /// <summary>Gets or sets text put after each folder name to form the collection name.</summary>
        public string NameSuffix { get; set; } = string.Empty;

        /// <summary>Gets or sets which media go into the collections.</summary>
        public MediaTypeFilter MediaType { get; set; } = MediaTypeFilter.All;

        /// <summary>Gets or sets the sort applied to every collection made from this folder.</summary>
        public CollectionSortBy SortBy { get; set; } = CollectionSortBy.ReleaseYear;

        /// <summary>Gets or sets the sort order.</summary>
        public CollectionSortOrder SortOrder { get; set; } = CollectionSortOrder.Ascending;

        /// <summary>Gets or sets a value indicating whether this folder is processed.</summary>
        public bool Enabled { get; set; } = true;

        /// <summary>
        /// Gets or sets the names of the sub-folders that become collections. Only these:
        /// a sub-folder added later stays out until it is ticked on the settings page.
        /// </summary>
        public List<string> SelectedFolders { get; set; } = new List<string>();
    }
}
