// RN-28: a HIGH customer without contact for over 5 business days stands out.
export function NoContactWarning() {
  return (
    <p className="text-label text-status-error-ink">
      Risco alto sem contato há mais de 5 dias úteis
    </p>
  );
}
