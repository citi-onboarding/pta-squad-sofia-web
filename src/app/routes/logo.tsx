import logoOnDark from "../assets/logo-on-dark.png";
import logoOnLight from "../assets/logo-on-light.png";

type LogoProps = {
  // The background it sits on.
  on: "light" | "dark";
  className: string;
};

// The client's logo, from the prototype: navy for light backgrounds, white for
// the navy block of the sign-in page.
export function Logo({ on, className }: LogoProps) {
  return (
    <img
      src={on === "dark" ? logoOnDark : logoOnLight}
      alt="DistriLux"
      width={720}
      height={150}
      className={`w-auto ${className}`}
    />
  );
}
