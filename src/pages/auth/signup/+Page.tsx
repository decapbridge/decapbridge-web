import {
  Title,
  Text,
  Stack,
  Anchor,
  Group,
  Paper,
  Button,
  TextInput,
  Divider,
} from "@mantine/core";
import { useData } from "vike-react/useData";
import { z } from "zod";

import InternalLink from "/src/components/core/InternalLink";
import type { Data } from "./+data";
import useAuthActions from "/src/hooks/useAuthActions";
import { TbAt, TbLock } from "react-icons/tb";
import PasswordStrength from "./PasswordStrength";
import useAsyncForm, { FormWrapper } from "/src/hooks/useAsyncForm";
import { useCallback, useEffect, useState } from "react";
import { getDirectusUrl } from "/src/utils/constants";
import { MicrosoftIcon } from "/src/components/ui/MicrosoftIcon";
import { GoogleIcon } from "/src/components/ui/GoogleIcon";
import { env } from "/src/utils/env";
import { usePageContext } from "vike-react/usePageContext";

const schema = z.object({
  first_name: z.string(),
  last_name: z.string(),
  email: z.email().max(255),
  password: z.string().min(8).max(255).optional(),
});

const SignupPage: React.FC = () => {
  const content = useData<Data>();
  const { signup } = useAuthActions();
  const { urlParsed } = usePageContext();
  const [verificationSentTo, setVerificationSentTo] = useState<string>();

  useEffect(() => {
    if (urlParsed.search.plan) {
      localStorage.setItem("pendingPlan", urlParsed.search.plan);
    }
  }, []);

  const form = useAsyncForm({
    schema,
    initialValues: {
      first_name: "",
      last_name: "",
      email: "",
      password: undefined,
    },
    action: async (values) => {
      const needsVerification = await signup({
        first_name: values.first_name,
        last_name: values.last_name,
        email: values.email,
        password: values.password!,
      });
      if (needsVerification) {
        setVerificationSentTo(values.email);
      }
    },
  });

  const passwordProps = form.getInputProps("password");

  const ssoRedirectUrl = `${getDirectusUrl()}/sso-exchange-token`;

  const getSsoRedirectUrl = useCallback(
    (provider: string) => {
      return `${getDirectusUrl()}/auth/login/${provider}?redirect=${encodeURIComponent(
        ssoRedirectUrl,
      )}`;
    },
    [ssoRedirectUrl],
  );

  if (verificationSentTo) {
    return (
      <Stack m="auto" maw={520}>
        <Paper withBorder shadow="md" p="xl" radius="lg">
          <Stack>
            <Title ta="center" order={2}>
              Check your inbox
            </Title>
            <Text ta="center">
              We sent a link to <b>{verificationSentTo}</b>. Click it to
              activate your account.
            </Text>
            <Text ta="center" c="dimmed" size="sm">
              Nothing after a few minutes? Check your spam folder, or{" "}
              <Anchor
                component="button"
                type="button"
                size="sm"
                onClick={() => window.location.reload()}
              >
                sign up again
              </Anchor>
              . Already have an account?{" "}
              <Anchor component={InternalLink} href="/auth/login">
                Log in
              </Anchor>{" "}
              or{" "}
              <Anchor component={InternalLink} href="/auth/password/forgot">
                reset your password
              </Anchor>
              .
            </Text>
          </Stack>
        </Paper>
      </Stack>
    );
  }

  return (
    <Stack m="auto" maw={520}>
      <Paper withBorder shadow="md" p="xl" radius="lg">
        <FormWrapper form={form} radius={0} shadow="none">
          <Stack gap="lg">
            <Stack gap={0}>
              <Title ta="center" order={2}>
                {content.header}
              </Title>
              <Group gap={6} justify="center" align="center">
                <Text c="dimmed" size="sm">
                  {content.sub_header}
                </Text>
                <Anchor component={InternalLink} href="/auth/login" size="sm">
                  {content.login}
                </Anchor>
              </Group>
            </Stack>
            {env("VITE_DECAPBRIDGE_AUTH_PROVIDERS") && (
              <>
                <Group justify="center">
                  {env("VITE_DECAPBRIDGE_AUTH_PROVIDERS")?.includes(
                    "google",
                  ) && (
                    <Button
                      leftSection={<GoogleIcon />}
                      variant="default"
                      component="a"
                      href={getSsoRedirectUrl("google")}
                    >
                      Signup with Google
                    </Button>
                  )}
                  {env("VITE_DECAPBRIDGE_AUTH_PROVIDERS")?.includes(
                    "microsoft",
                  ) && (
                    <Button
                      leftSection={<MicrosoftIcon />}
                      variant="default"
                      component="a"
                      href={getSsoRedirectUrl("microsoft")}
                    >
                      Signup with Microsoft
                    </Button>
                  )}
                </Group>
                <Divider label="OR, fill-in details" labelPosition="center" />
              </>
            )}
            <Stack>
              <Group grow>
                <TextInput
                  name="first_name"
                  label="First name"
                  placeholder="My first name"
                  {...form.getInputProps("first_name")}
                  autoFocus={!form.values.first_name}
                />
                <TextInput
                  name="last_name"
                  label="Last name"
                  placeholder="My last name"
                  {...form.getInputProps("last_name")}
                />
              </Group>

              <TextInput
                name="email"
                label="Email"
                placeholder="email@example.com"
                leftSection={<TbAt size={16} />}
                required
                {...form.getInputProps("email")}
              />
              <PasswordStrength
                name="password"
                label="Password"
                placeholder="Your password"
                leftSection={<TbLock size={16} />}
                required
                {...passwordProps}
                value={passwordProps.value ?? ""}
                autoComplete="new-password"
                autoFocus={Boolean(form.values.first_name)}
              />
              {form.errors.action && (
                <Group justify="center">{form.errors.action}</Group>
              )}
              <Group>
                <Button
                  {...form.submitButtonProps}
                  fullWidth
                  accessKey="s"
                  mt="xs"
                >
                  Sign up
                </Button>
              </Group>
            </Stack>
          </Stack>
        </FormWrapper>
      </Paper>
    </Stack>
  );
};

export default SignupPage;
