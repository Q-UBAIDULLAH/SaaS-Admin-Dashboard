import AuthForm from "@/components/AuthForm";

export default function LoginPage() {
  return (
    <AuthForm
      title="Sign in to Teamdesk"
      subtitle="Use the email and password for your organization."
      endpoint="/auth/login"
      submitLabel="Sign in"
      fields={[
        { name: "email", label: "Email", type: "email", autoComplete: "email" },
        { name: "password", label: "Password", type: "password", autoComplete: "current-password" },
      ]}
      footer={{ text: "New here?", href: "/register", link: "Create an organization" }}
    />
  );
}
