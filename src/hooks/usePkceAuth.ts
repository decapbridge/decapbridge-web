import { usePageContext } from "vike-react/usePageContext";
import { getDirectusUrl } from "../utils/constants";
import { useCallback, useEffect, useState } from "react";
import { navigate } from "vike/client/router";
import { customEndpoint } from "@directus/sdk";
import directus, { Site } from "../utils/directus";
import isHttpUrl from "../utils/isHttpUrl";
import isCmsAddress from "../utils/isCmsAddress";
import { defaultLoginRedirect } from "./useAuthActions";
import useMaybeUser from "./useMaybeUser";

// This is specifically for login page
const usePkceAuth = () => {
  const { urlParsed } = usePageContext();

  const isPkceFlow =
    urlParsed.search["site_id"] &&
    urlParsed.search["state"] &&
    urlParsed.search["redirect_uri"];

  const { user } = useMaybeUser();

  const [unknownAddress, setUnknownAddress] = useState<{
    siteName: string;
    cmsUrl: string;
    host: string;
  }>();

  const sendToCms = async (confirmed: boolean) => {
    const redirectUri = urlParsed.search["redirect_uri"] ?? "";
    if (!isHttpUrl(redirectUri)) {
      throw new Error("Invalid redirect_uri");
    }
    const address = new URL(redirectUri, window.location.href);
    const siteId = urlParsed.search["site_id"] ?? "";
    const sitePath = `/sites/${encodeURIComponent(siteId)}`;
    let result: string;
    try {
      const site = await directus.request(
        customEndpoint<Pick<Site, "name" | "repo" | "cms_url">>({
          path: `/items${sitePath}`,
          params: { fields: ["name", "repo", "cms_url"] },
        }),
      );
      const confirmedKey = `cms-address:${siteId}:${address.origin}`;
      if (confirmed) {
        localStorage.setItem(confirmedKey, "1");
      }
      if (!isCmsAddress(site.cms_url, address) && !localStorage.getItem(confirmedKey)) {
        if (window.top === window.self) {
          setUnknownAddress({
            siteName: site.name || site.repo.split("/")[1],
            cmsUrl: site.cms_url,
            host: address.host,
          });
        }
        return;
      }
      const { code } = await directus.request(
        customEndpoint<{ code: string }>({
          method: "POST",
          path: `${sitePath}/code`,
        }),
      );
      result = `code=${code}`;
    } catch (error: any) {
      const message =
        error?.errors?.error_description ?? error?.errors?.[0]?.message ?? "Error logging in.";
      result = `error=access_denied&error_description=${encodeURIComponent(message)}`;
    }
    window.location.href = `${redirectUri}?state=${urlParsed.search.state}&${result}`;
  };

  useEffect(() => {
    const doPageLoad = async () => {
      if (user) {
        if (isPkceFlow) {
          await sendToCms(false);
        } else {
          await navigate(defaultLoginRedirect);
        }
      }
    };
    doPageLoad();
  }, [user]);

  let ssoRedirectUrl = `${getDirectusUrl()}/sso-exchange-token`;
  if (isPkceFlow) {
    ssoRedirectUrl = `${getDirectusUrl()}/sites/${urlParsed.search["site_id"]
      }/sso-callback?state=${urlParsed.search.state}&redirect_uri=${encodeURIComponent(urlParsed.search["redirect_uri"] ?? "")}`;
  }

  const getSsoRedirectUrl = useCallback((provider: string) => {
    return `${getDirectusUrl()}/auth/login/${provider}?redirect=${encodeURIComponent(
      ssoRedirectUrl
    )}`
  }, [ssoRedirectUrl])

  return {
    isPkceFlow,
    getSsoRedirectUrl,
    unknownAddress,
    confirmAddress: () => sendToCms(true),
  }

}

export default usePkceAuth;