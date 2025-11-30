## PRD: Chrome Extension for Curated Content → WordPress

### 1. Overview

**Product name (working)**: WP DropShot  
**Goal**: Allow the user to publish curated content (images, videos, posts) from any web page directly to their WordPress blog (`boris.hr`) with minimal friction, preserving the editorial style seen on the blog (`https://boris.hr/blog/`).

### 2. Objectives & Success Metrics

- **Primary objective**: Reduce friction and time needed to publish a curated post to WordPress while browsing.
- **Success metrics**:
  - **Time-to-publish**: Create and publish a curated post in ≤ 60 seconds from opening the extension.
  - **Adoption**: ≥ 80% of curated posts on the blog created via the extension within 1 month of launch.
  - **Error rate**: < 2% of publish attempts fail due to extension or API errors.

### 3. Target User & Use Cases

- **User**: Single primary user (site owner/editor) of `boris.hr` who curates content (images, videos, quotes, etc.) into short posts similar to existing content categories like Illustration, Architecture, AI Generated, Videos, etc. (`https://boris.hr/blog/`)

**Core use cases**:
- **UC1**: While viewing a Reddit post, open the extension, quickly set title and category, confirm the main image, set the author/credit, and publish a post to WordPress.
- **UC2**: While viewing a YouTube video, open the extension, use the video as embedded media in the post content, add author (channel or creator), assign categories, and publish.
- **UC3**: While viewing an article, image, or media page, open the extension, select a primary image, add credit, assign categories, and save as a draft in WordPress.
- **UC4**: Edit pre-filled fields (title, author, image/video selection) before publishing to ensure correct formatting and attribution consistent with existing posts.

### 4. High-Level Experience

When the user is on any web page (e.g., Reddit, YouTube, image page):

1. User clicks the extension icon.
2. Extension opens a popup:
   - Pre-fills **Title** (from page metadata or selection).
   - Shows **Source URL** (read-only).
   - Attempts to detect and show **primary media** (image or video).
   - Allows user to specify **Author / Credit**.
   - Allows the user to select **Categories** that map to WordPress categories such as *AI Generated, Architecture, Illustration, Movies & Series, Photography, Street Art, Videos*, etc., matching current blog taxonomy (`https://boris.hr/blog/`).
3. User can:
   - Adjust title.
   - Change or confirm selected media.
   - Enter/adjust credit (e.g., “Credit: HeatlyBros”, “Credit: AP News”, consistent with how credits appear on the blog).
   - Choose post status: Draft or Publish.
4. User clicks **Publish** (or **Save Draft**).
5. Extension sends the post to WordPress via the REST API, creating a post that:
   - Uses the chosen categories.
   - Contains post content with:
     - Embedded media (image or oEmbed video).
     - Author/credit directly below media (e.g., “Credit: [Author]”) mirroring current style (`https://boris.hr/blog/`).
   - Optionally sets a featured image where applicable.

### 5. Functional Requirements

#### 5.1 Authentication & Configuration

- **FR1**: Provide a simple **Settings** screen (options page) accessible from Chrome’s extension details or a gear icon in the popup.
- **FR2**: In Settings, allow configuration of:
  - **WordPress site URL** (e.g., `https://boris.hr`).
  - **Authentication** for the WordPress REST API (e.g., Application Password or token).
  - **Default post status**: Draft vs Publish.
  - **Default category** (used when none is selected in the popup).
- **FR3**: Securely store credentials using Chrome extension storage APIs.

#### 5.2 Category Management

- **FR4**: On first successful configuration or on demand, fetch available **WordPress categories** via the WordPress REST API.
- **FR5**: Cache these categories locally; refresh on:
  - Settings save.
  - Manual refresh button in the popup.
- **FR6**: In popup, show categories as a **multi-select** (checkbox list or pill toggles).
- **FR7**: Allow selecting at least one category; enforce at least one category is chosen (or use default category when none is selected).

#### 5.3 Content Detection & Pre-Fill

- **FR8**: When opening the popup, attempt to detect and pre-fill:
  - **Title**:
    - Use document title or Open Graph `og:title`.
  - **Primary media**:
    - For image-based pages: main image (`og:image`, largest image, or user’s current right-click target when relevant).
    - For YouTube or similar video sites: video URL and thumbnail via metadata (`og:video`, `og:image`).
  - **Author / Credit suggestion**:
    - For YouTube: channel name.
    - For Reddit: post author where available.
    - Otherwise leave blank to be filled manually.
- **FR9**: Display detected media in the popup:
  - **Images**: show thumbnail preview.
  - **Videos**: show thumbnail and indicate it’s a video (e.g., play icon or “Video” label).
- **FR10**: Provide **controls to override media**:
  - Pick another detected image on the page (simple gallery of found image URLs).
  - For video pages, allow switching between embedding the video vs using a thumbnail image.

#### 5.4 Post Content Construction

- **FR11**: The extension must generate the WordPress post **content HTML** to follow the structure consistent with existing curated posts on the blog (`https://boris.hr/blog/`):
  - For **image** posts:
    - Embed selected image (e.g., `<img>` or block equivalent) in the content.
    - Directly below, insert a **credit line**:
      - Example: `Credit: HeatlyBros` or `Credit: AP News`.
  - For **video** posts (e.g., YouTube):
    - Embed the video via a URL suitable for WordPress oEmbed (placing the raw YouTube URL in content).
    - Directly below, insert a **credit line**, where the author is typically the channel or creator.
- **FR12**: Include the **source URL** at the end or in a meta line if desired (configurable or at least easily extendable).
- **FR13**: Ensure formatting is minimal and clean (no unnecessary inline styles or complex markup).

#### 5.5 Publishing Flow

- **FR14**: The popup must include fields:
  - **Title** (text input, required).
  - **Categories** (multi-select, required or fall back to default).
  - **Author / Credit** (text input, optional but strongly encouraged).
  - **Media preview** (read-only preview with possibility to change selection).
  - **Post visibility control**:
    - Radio buttons or dropdown for **Draft** vs **Publish**.
- **FR15**: **Publish / Save draft** action:
  - Build a WordPress post payload:
    - `title`
    - `content` (HTML with embedded media + credit line)
    - `status` (draft/publish)
    - `categories` (IDs)
    - Optional: `featured_media` if using uploaded/linked image.
  - Send via WordPress REST API.
- **FR16**: On success:
  - Show a confirmation message and link to the new post.
- **FR17**: On failure:
  - Show a clear error message and encourage retry or copying the payload (for manual use if necessary).

#### 5.6 Error Handling & Edge Cases

- **FR18**: If no media is detected:
  - Show a message: “No image or video detected. You can still publish a text-only post.”
  - Allow publishing with only title and credit if desired.
- **FR19**: If authentication fails:
  - Display a clear error banner.
  - Provide a link/button to open **Settings**.
- **FR20**: If categories fail to load:
  - Show a fallback UI with a note.
  - Allow selecting “Default category” only, or require the user to retry once connection is restored.

### 6. Non-Functional Requirements

- **NFR1**: **Performance**:
  - Popup must load in ≤ 500 ms after clicking the extension icon (excluding first-time category fetch).
- **NFR2**: **Security**:
  - Use HTTPS for all communication with WordPress.
  - Do not expose auth tokens in logs or UI.
- **NFR3**: **Reliability**:
  - Graceful handling of network issues; retries (1–2 attempts) for transient failures.
- **NFR4**: **Maintainability**:
  - Clear separation between:
    - Page scraping/content detection.
    - UI/popup.
    - WordPress API client.

### 7. UX & UI Requirements

#### 7.1 Popup Layout

- **Top section**:
  - **Title input** (single-line, full-width).
- **Middle section**:
  - **Media preview**:
    - Thumbnail for image or video.
    - Button/link: **Change media** to open simple selector.
  - **Author / Credit field**:
    - Label: “Author / Credit”.
    - Hint text: “e.g., HeatlyBros, AP News”.
- **Category section**:
  - List of categories with checkboxes.
  - Scrollable if many.
- **Status & actions**:
  - Radio/selector: **Draft** / **Publish**.
  - Primary button: **Publish** (or **Save Draft** depending on status).
  - Secondary link: “Open Settings”.

#### 7.2 Settings Page

- Inputs for:
  - WordPress URL.
  - Auth method and credentials.
  - Default category (dropdown from fetched categories).
  - Default status.
- Button: **Test connection**.
- Button: **Refresh categories**.

### 8. Data Model (Extension-Side)

- **Config**:
  - `wpUrl: string`
  - `authType: 'applicationPassword' | 'token'`
  - `authCredentials: { user: string; password: string }` or `token: string`
  - `defaultStatus: 'draft' | 'publish'`
  - `defaultCategoryId: number | null`
- **Cached categories**:
  - `categories: { id: number; name: string; slug: string }[]`
- **Draft post (before send)**:
  - `title: string`
  - `contentHtml: string`
  - `status: 'draft' | 'publish'`
  - `categoryIds: number[]`
  - `media: { type: 'image' | 'video'; url: string; thumbnailUrl?: string } | null`
  - `credit: string`
  - `sourceUrl: string`

### 9. Technical Considerations

- **Platform**: Chrome extension (Manifest v3).
- **Permissions**:
  - `activeTab` for reading page metadata and content.
  - `storage` for saving configuration and cached categories.
  - `https://boris.hr/*` (or configured domain) for REST API calls.
- **Content Script vs Background**:
  - Use **content script** to extract metadata and media URLs.
  - Use **background/service worker** to interact with WordPress API.
  - Use **message passing** between popup, content script, and background.

### 10. Out of Scope (Initial Version)

- Tag management (only categories in v1).
- Editing existing WordPress posts.
- Bulk curation (e.g., collecting multiple items into one post).
- Multi-site or multi-user support.

### 11. Open Questions

- **OQ1**: Should the source URL be automatically included in the content (e.g., “Source: [link]”) or just stored as meta?
- **OQ2**: Should the extension attempt to upload images to WordPress media library, or only embed remote images by URL?
- **OQ3**: Should there be per-domain default category mappings (e.g., YouTube → Videos, AP News → Photography/News)?


