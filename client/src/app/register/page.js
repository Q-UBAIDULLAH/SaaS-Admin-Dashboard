import AuthForm from "@/components/AuthForm";

export default function RegisterPage() {
  return (
    <AuthForm
      title="Create your organization"
      subtitle="You'll be the owner and can invite your team afterwards."
      endpoint="/auth/register"
      submitLabel="Create organization"
      fields={[
        { name: "name", label: "Your name", autoComplete: "name" },
        { name: "email", label: "Email", type: "email", autoComplete: "email" },
        { name: "password", label: "Password (8+ characters)", type: "password", autoComplete: "new-password" },
        { name: "organizationName", label: "Organization name" },
      ]}
      footer={{ text: "Already have an account?", href: "/login", link: "Sign in" }}
    />
  );
}
