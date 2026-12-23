import { phone } from "./common.js";

// Keep the network when comparing handles. A plain @nick may belong to either network.
export const socialKey = (social) =>
  (social ?? "").toLowerCase().replace(/[ @]/g, "");
export const socialColumn = "lower(translate(coalesce(social,''),' @',''))";

export async function similarGuests(q, guest, except = null) {
  const key = socialKey(guest.social);
  const nick = key.split("·").at(-1);
  return q(
    `select id,name,raw,balance,social from guests
     where id is distinct from $1::integer and (
       phone=$2 or lower(name)=lower($3)
       or ($4<>'' and (${socialColumn}=$4 or ${socialColumn}=$5
         or (position('·' in $4)=0 and split_part(${socialColumn},'·',2)=$4)))
     ) order by id`,
    except,
    phone(guest.raw) || null,
    guest.name,
    key,
    nick || null,
  );
}
