/** A post's address: its file's path without the language folder (`en/my-post` is at /blog/my-post/). */
export const postPath = (id: string) => `/blog/${id.split('/').slice(1).join('/')}/`;
