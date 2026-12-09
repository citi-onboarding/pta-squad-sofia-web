import { Link } from "react-router-dom";

import { HOME_PATH } from "../route-access";

export function HomeLink() {
  return (
    <Link
      to={HOME_PATH}
      className="inline-flex min-h-11 items-center self-start rounded-pill bg-primary px-5 text-body-strong text-on-primary transition duration-press ease-press hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      Voltar para a tela inicial
    </Link>
  );
}
