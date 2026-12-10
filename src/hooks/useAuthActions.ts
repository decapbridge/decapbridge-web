import { registerUser, serverInfo } from "@directus/sdk";
import { useQueryClient } from "@tanstack/react-query";
import { notifications } from "@mantine/notifications";

import directus from "/src/utils/directus";
import navigate from "/src/utils/navigate";
import useGlobalData from "./useGlobalData";
import { useCallback } from "react";

export const defaultLoginRedirect = "/dashboard/sites";

interface SignupParams {
  first_name: string;
  last_name: string;
  email: string;
  password: string;
}

const useAuthActions = () => {
  const { misc } = useGlobalData();
  const queryClient = useQueryClient();
  // Resolves to true when the account still needs its email verified.
  const signup = useCallback(
    async ({ first_name, last_name, email, password }: SignupParams) => {
      const { project } = await directus.request(serverInfo());
      const verifyEmail = Boolean(project?.public_registration_verify_email);
      await directus.request(
        registerUser(email, password, {
          first_name: first_name || undefined,
          last_name: last_name || undefined,
          verification_url: verifyEmail ? `${window.location.origin}/auth/login` : undefined,
        }),
      );
      if (verifyEmail) {
        return true;
      }
      // Registering a taken address succeeds silently; only the login fails.
      await directus.login({ email, password }, { mode: "json" }).catch(() => {
        throw new Error("This email is already used.");
      });
      await queryClient.invalidateQueries({
        queryKey: ["user"],
        refetchType: "all",
      });
      await navigate(defaultLoginRedirect);
      return false;
    },
    []
  );

  const logout = useCallback(async () => {
    await directus.logout();
    await queryClient.invalidateQueries({
      queryKey: ["user"],
      refetchType: "all",
    });
    await queryClient.clear();
    notifications.show({
      color: "green",
      message: misc.logged_out_success,
    });
  }, [queryClient, misc.logged_out_success]);

  return {
    signup,
    logout,
  };
};

export default useAuthActions;
