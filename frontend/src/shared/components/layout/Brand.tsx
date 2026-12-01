import { Link } from "react-router-dom";

export function Brand() {
  return (
    <Link className="brand" to="/" aria-label="交大電機系學會首頁">
      <img className="brand-mark" src={`${import.meta.env.BASE_URL}nycu-ee-logo.png`} alt="" />
      <span>
        <strong>交大電機系學會</strong>
        <small>Electrical and Electronics engineering</small>
      </span>
    </Link>
  );
}
