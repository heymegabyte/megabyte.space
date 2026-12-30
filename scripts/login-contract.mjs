// Check only the public sign-in page. Authenticated probes use a separate test account.
export function inspectLogin(html) {
  const social = /sign-in\/social/.test(html);
  return {
    gate: /data-testid="login-gate"/.test(html),
    google: social && /Continue with Google/i.test(html),
    github: social && /Continue with GitHub/i.test(html),
    magicLink: /type="email"/i.test(html) && /sign-in\/magic-link/.test(html),
    passwordless: !/\btype\s*=\s*["']?password\b|mb-password/i.test(html),
  };
}
