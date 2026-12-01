import { getAdminMenu } from "./adminMenu";
import { getAccountantMenu } from "./accountantMenu";
import { getReceptionistMenu } from "./receptionistMenu";
import { getStudentMenu } from "./studentMenu";
import { getTutorMenu } from "./tutorMenu";

export function buildNavItems(role, context) {
  switch (role) {
    case "admin":
      return getAdminMenu(context);
    case "receptionist":
      return getReceptionistMenu(context);
    case "accountant":
      return getAccountantMenu(context);
    case "tutor":
      return getTutorMenu(context);
    case "student":
      return getStudentMenu(context);
    default:
      return [];
  }
}

export { tutorLibraryMenu } from "./tutorMenu";
