// Relative URLs resolve against the page, so they pass; javascript: and data: do not.
const isHttpUrl = (url: string) =>
  /^https?:$/.test(new URL(url, window.location.href).protocol);

export default isHttpUrl;
