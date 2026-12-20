// The host of the site's CMS URL, a subdomain of it, or the visitor's own computer.
const isCmsAddress = (cmsUrl: string, address: URL) => {
  if (["localhost", "127.0.0.1"].includes(address.hostname)) {
    return true;
  }
  if (address.protocol !== "https:") {
    return false;
  }
  try {
    const host = new URL(cmsUrl).hostname.replace(/^www\./, "");
    return (
      host !== "" &&
      (address.hostname === host || address.hostname.endsWith(`.${host}`))
    );
  } catch {
    return false;
  }
};

export default isCmsAddress;
