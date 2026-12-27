// Alles, was sich öfter ändert, steht hier. / Everything that changes often lives here.
window.WEIZTECH_CONFIG = {
  email: "weiztech@proton.me",
  phones: [
    { display: "0650 709 25 27", link: "+436507092527" },
    { display: "0677 616 58 695", link: "+4367761658695" }
  ],
  // WhatsApp number without "+". Leave empty to remove the WhatsApp buttons.
  whatsapp: "436507092527",
  // Prices in euro. All prices on every page follow these two numbers.
  prices: { first30: 45, extra30: 20 },
  // Optional offer. Example:
  // promo: { name: "Frühlings-Aktion", first30: 35, ends: "2027-05-01T00:00:00+02:00", endLabel: "30. April" }
  promo: null,
  // Optional real photo of the two of you, e.g. "assets/bilder/team.jpg". It replaces the drawing under "Über uns".
  teamPhoto: "",
  backendUrl: "https://kpjbaramdzvjyfkjrqte.supabase.co/functions/v1/submit-request"
};
