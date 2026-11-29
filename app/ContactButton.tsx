"use client";

// The address never appears in the HTML or as a plain string in the JS bundle.
// It's XOR-encoded and only decoded when someone clicks the button.
const ENCODED = [123, 113, 117, 118, 114, 116, 124, 108, 109, 73, 82, 77, 77, 100, 73, 79, 81, 77, 7, 73, 68, 65];
const decode = () => ENCODED.map((c, i) => String.fromCharCode(c ^ (23 + i))).join("");

export default function ContactButton() {
  return (
    <button
      type="button"
      className="contact"
      onClick={() => {
        window.location.href = "mailto:" + decode();
      }}
    >
      Get in touch
    </button>
  );
}
