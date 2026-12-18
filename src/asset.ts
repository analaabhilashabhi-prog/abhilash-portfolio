/** A file from /public, wherever the site is served from: the domain root or a sub-path (GitHub Pages). */
export const asset = (path: string) => import.meta.env.BASE_URL + path.replace(/^\//, '');
