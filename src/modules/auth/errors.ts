export function getRegistrationErrorKey(code: string | undefined) {
  switch (code) {
    case "weak_password":
      return "contrasena_debil";
    case "email_address_invalid":
      return "correo";
    case "email_exists":
    case "user_already_exists":
      return "cuenta_existente";
    case "email_address_not_authorized":
      return "correo_no_autorizado";
    case "over_email_send_rate_limit":
      return "limite_correo";
    case "over_request_rate_limit":
      return "limite_solicitudes";
    case "signup_disabled":
      return "registro_deshabilitado";
    default:
      return "registro";
  }
}
