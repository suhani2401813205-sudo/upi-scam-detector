// server/utils/mask.js
// Privacy: database mein user ke message ka "masked" version save hota hai, asli nahi.
// Kyunki log kabhi-kabhi live OTP, phone number ya card number paste kar dete hain.
// Note: ML service ko ASLI text bhejte hain (rules ko phone number chahiye callback pakadne ke liye),
// lekin MongoDB mein sirf masked text jaata hai.

function maskSensitive(text) {
  return String(text)
    // OTP / PIN / CVV ke aas-paas ke 4-8 digit ko chhupao: "OTP 628391" -> "OTP ******"
    .replace(
      /(otp|pin|cvv|code|ओटीपी|पिन)([^\d\n]{0,15})(\d{4,8})/gi,
      (_, word, gap, digits) => `${word}${gap}${"*".repeat(digits.length)}`
    )
    // Lambe numbers (phone, card, account: 9 se 19 digits, beech mein space/hyphen ho sakta hai)
    .replace(/(?<!\d)\d(?:[ -]?\d){8,18}(?!\d)/g, "[number hidden]");
}

module.exports = maskSensitive;
