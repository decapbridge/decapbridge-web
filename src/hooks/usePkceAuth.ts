import { usePageContext } from "vike-react/usePageContext";
import { getDirectusUrl } from "../utils/constants";
import { useCallback, useEffect } from "react";
import { navigate } from "vike/client/router";
import { customEndpoint } from "@directus/sdk";
import directus from "../utils/directus";
import isHttpUrl from "../utils/isHttpUrl";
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

  useEffect(() => {
    const doPageLoad = async () => {
      if (user) {
        if (isPkceFlow) {
          const redirectUri = urlParsed.search["redirect_uri"] ?? "";
          if (!isHttpUrl(redirectUri)) {
            throw new Error("Invalid redirect_uri");
          }
          let result: string;
          try {
            const { code } = await directus.request(
              customEndpoint<{ code: string }>({
                method: "POST",
                path: `/sites/${encodeURIComponent(urlParsed.search["site_id"] ?? "")}/code`,
              }),
            );
            result = `code=${code}`;
          } catch (error: any) {
            const message = error?.errors?.error_description ?? "Error logging in.";
            result = `error=access_denied&error_description=${encodeURIComponent(message)}`;
          }
          window.location.href = `${redirectUri}?state=${urlParsed.search.state}&${result}`;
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
    getSsoRedirectUrl
  }

}

export default usePkceAuth;