export const socialNetworks = [
  "Instagram",
  "Telegram",
  "ВКонтакте",
  "WhatsApp",
  "Другая",
];

export function socialFromSource(name) {
  const source = (name ?? "").toLowerCase().trim();
  if (["instagram", "инстаграм", "инста"].includes(source)) return "Instagram";
  if (["telegram", "телеграм", "тг"].includes(source)) return "Telegram";
  if (["вконтакте", "vk", "вк"].includes(source)) return "ВКонтакте";
  if (["whatsapp", "ватсап"].includes(source)) return "WhatsApp";
  return "";
}
