import {
  Title,
  Text,
  Group,
  Stack,
  Anchor,
  Button,
  Divider,
  Paper,
  PasswordInput,
  TextInput,
} from "@mantine/core";
import { useData } from "vike-react/useData";

import InternalLink from "/src/components/core/InternalLink";
import type { Data } from "./+data";
import { usePageContext } from "vike-react/usePageContext";
import { TbAt, TbLock } from "react-icons/tb";
import useAsyncForm, { FormWrapper } from "/src/hooks/useAsyncForm";
import { useQueryClient } from "@tanstack/react-query";
import usePkceAuth from "/src/hooks/usePkceAuth";
import { defaultLoginRedirect } from "/src/hooks/useAuthActions";
import directus from "/src/utils/directus";
import { getDirectusUrl } from "/src/utils/constants";
import { notifications } from "@mantine/notifications";
import { useEffect } from "react";
import z from "zod";
import { MicrosoftIcon } from "/src/components/ui/MicrosoftIcon";
import { GoogleIcon } from "/src/components/ui/GoogleIcon";
import { env } from "/src/utils/env";

const schema = z.object({
  email: z.email().max(255),
  password: z.string().min(3).max(255),
});

const LoginPage: React.FC = () => {
  const content = useData<Data>();

  const { urlParsed } = usePageContext();

  const queryClient = useQueryClient();

  const { isPkceFlow, getSsoRedirectUrl, unknownAddress, confirmAddress } =
    usePkceAuth();

  const form = useAsyncForm({
    allowMultipleSubmissions: true,
    loadingOverlay: true,
    schema,
    initialValues: {
      email: "",
      password: "",
    },
    action: async ({ email, password }) => {
      await directus.login({ email, password }, { mode: "json" }).catch(() => {
        throw new Error("Wrong password or unverified email.");
      });
      await queryClient.invalidateQueries({
        queryKey: ["user"],
        refetchType: "all",
      });
    },
  });

  // Links in signup verification emails land here. Plain fetch: Directus rejects
  // any request that carries a stale session token, public routes included.
  useEffect(() => {
    const token = urlParsed.search["token"];
    if (!token) return;
    fetch(`${getDirectusUrl()}/users/register/verify-email?token=${token}`)
      .then((response) => response.ok, () => false)
      .then((verified) =>
        notifications.show(
          verified
            ? { color: "green", message: "Email verified, you can log in." }
            : { color: "red", message: "This link is invalid or already used. Try logging in." },
        ),
      );
  }, []);

  if (unknownAddress) {
    return (
      <Paper m="auto" maw={420} withBorder shadow="md" p="xl" radius="lg">
        <Stack>
          <Title ta="center" order={4}>
            Sign into {unknownAddress.siteName}?
          </Title>
          <Text style={{ overflowWrap: "anywhere" }}>
            This site's registered address is{" "}
            <b>{unknownAddress.cmsUrl}</b>. You are signing in from{" "}
            <b>{unknownAddress.host}</b>.
          </Text>
          <Text>
            Continue only if you opened the CMS at that address yourself.
          </Text>
          <Group grow>
            <Button
              variant="default"
              component={InternalLink}
              href={defaultLoginRedirect}
            >
              Cancel
            </Button>
            <Button onClick={confirmAddress}>Continue</Button>
          </Group>
          <Text c="dimmed" size="sm">
            Site owner? Update the CMS URL in your site settings to skip this
            step.
          </Text>
        </Stack>
      </Paper>
    );
  }

  return (
    <Stack m="auto" maw={420} gap={0}>
      <FormWrapper form={form} withBorder shadow="md" p="xl" radius="lg">
        <Stack>
          <Stack gap={0}>
            {urlParsed.search["site_name"] ? (
              <Title ta="center" order={4}>
                Sign into {urlParsed.search["site_name"]}
              </Title>
            ) : (
              <Title ta="center" order={4} mb="xs">
                {content.header}
              </Title>
            )}
          </Stack>

          {env('VITE_DECAPBRIDGE_AUTH_PROVIDERS') && (
            <>
              <Group grow>
                {env('VITE_DECAPBRIDGE_AUTH_PROVIDERS')?.includes(
                  "google",
                ) && (
                  <Button
                    leftSection={<GoogleIcon />}
                    variant="default"
                    component="a"
                    href={getSsoRedirectUrl("google")}
                  >
                    Google
                  </Button>
                )}
                {env('VITE_DECAPBRIDGE_AUTH_PROVIDERS')?.includes(
                  "microsoft",
                ) && (
                  <Button
                    leftSection={<MicrosoftIcon />}
                    variant="default"
                    component="a"
                    href={getSsoRedirectUrl("microsoft")}
                  >
                    Microsoft
                  </Button>
                )}
              </Group>
              <Divider label="Or continue with email" labelPosition="center" />
            </>
          )}
          <TextInput
            name="email"
            label={content.email.label}
            placeholder={content.email.placeholder}
            leftSection={<TbAt size={16} />}
            required
            {...form.getInputProps("email")}
            autoFocus
          />
          <Group pos="relative">
            <PasswordInput
              w="100%"
              name="password"
              label={content.password.label}
              placeholder={content.password.placeholder}
              leftSection={<TbLock size={16} />}
              required
              {...form.getInputProps("password")}
            />
            <Anchor
              component={InternalLink}
              href="/auth/password/forgot"
              size="xs"
              pos="absolute"
              top={4}
              right={0}
            >
              {content.forgot_password}
            </Anchor>
          </Group>
          {form.errors.action && (
            <Group justify="center">{form.errors.action}</Group>
          )}
          <Button {...form.submitButtonProps} fullWidth accessKey="s">
            {isPkceFlow ? content.login_pkce_button : content.login_button}
          </Button>
          {!isPkceFlow && (
            <Group gap={6} justify="center" align="center">
              <Text c="dimmed" size="sm">
                {content.sub_header}
              </Text>
              <Anchor component={InternalLink} href="/auth/signup" size="sm">
                {content.create_account}
              </Anchor>
            </Group>
          )}
        </Stack>
      </FormWrapper>
    </Stack>
  );
};

export default LoginPage;
