import { AddressBook } from "@/components/account/AddressBook";
import { formatPhone, requireCustomer } from "@/lib/customer/auth";
import { listAddresses } from "@/lib/orders/service";

export const metadata = { title: "Adreslerim" };

export default async function AddressesPage() {
  const c = await requireCustomer("/hesabim/adresler");
  const rows = await listAddresses(c.id);
  return (
    <AddressBook
      defaults={{ fullName: c.name, phone: formatPhone(c.phone) }}
      addresses={rows.map((a) => ({ id: a.id, title: a.title, fullName: a.fullName, phone: formatPhone(a.phone), city: a.city, district: a.district, neighbourhood: a.neighbourhood, line: a.line, street: a.street ?? "", buildingNo: a.buildingNo ?? "", floor: a.floor ?? "", flat: a.flat ?? "", directions: a.directions ?? "", isDefault: a.isDefault }))}
    />
  );
}
