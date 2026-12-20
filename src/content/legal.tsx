/**
 * DRAFT legal content. These are templates written to reflect how the site actually
 * handles data, NOT legal advice. Have them reviewed (DPDP Act 2023 + DPDP Rules,
 * Consumer Protection (E-Commerce) Rules 2020, FSSAI labelling) before launch.
 * Items marked [TO BE ADDED] must be filled in by the founders.
 */
type Doc = { title: string; updated: string; body: (contact: string) => React.ReactNode };

export const LEGAL: Record<string, Doc> = {
  privacy: {
    title: "Privacy policy",
    updated: "December 2026 (draft)",
    body: (contact) => (
      <>
        <p>The Melt Society (“we”, “us”) respects your privacy. This policy explains what personal data we collect, why, and the choices you have. We aim to follow India&apos;s Digital Personal Data Protection Act, 2023 and its rules.</p>
        <h2>What we collect</h2>
        <ul>
          <li><strong>Orders:</strong> name, email, phone number and delivery address — to fulfil and support your order.</li>
          <li><strong>Pre-order / waitlist:</strong> name, email, phone, optional city and the products you&apos;re interested in — to contact you when pre-orders open.</li>
          <li><strong>Contact form:</strong> the details and message you send us — to reply.</li>
          <li><strong>Reviews:</strong> the name and review you submit — published after moderation.</li>
          <li><strong>Payments:</strong> handled by our payment partner (Razorpay). We never receive or store your card, UPI PIN or bank credentials; we keep only a payment reference and status.</li>
        </ul>
        <h2>Cookies & analytics</h2>
        <p>Essential cookies keep your cart working and keep admin staff signed in. Only if you choose “Allow analytics” do we count anonymous visits using random IDs stored in your browser. We do not store IP addresses for analytics, do not use advertising trackers and do not sell data. You can change your choice any time via “Cookie settings” in the footer.</p>
        <h2>Marketing</h2>
        <p>We send launch news or offers only if you tick the optional marketing box. You can withdraw consent at any time by emailing us.</p>
        <h2>Who can see your data</h2>
        <p>Only authorised members of our team, through a password-protected admin dashboard with role-based access and audit logs. Service providers (hosting, payment, delivery partners) process data only as needed to provide their service.</p>
        <h2>How long we keep it</h2>
        <p>Order records are kept as long as required for tax and accounting obligations. Waitlist and contact data are deleted when no longer needed for the purpose you gave it, or on request. [Retention periods — TO BE CONFIRMED]</p>
        <h2>Your rights</h2>
        <p>You can ask to access, correct or erase your personal data, withdraw consent, nominate someone to exercise your rights, and raise a grievance. Contact our grievance officer: [Name — TO BE ADDED], {contact}. We will respond within the time required by law.</p>
        <h2>Security</h2>
        <p>Data is stored in access-controlled databases, transmitted over HTTPS, and admin passwords are stored only as secure hashes. No system is perfectly secure; if a breach affecting you occurs, we will notify you and the authorities as required.</p>
      </>
    ),
  },
  terms: {
    title: "Terms & conditions",
    updated: "December 2026 (draft)",
    body: (contact) => (
      <>
        <p>By using this website or placing an order you agree to these terms.</p>
        <h2>About us</h2>
        <p>The Melt Society — [registered business name, address, GSTIN and FSSAI licence number — TO BE ADDED]. Contact: {contact}.</p>
        <h2>Products</h2>
        <p>Our chocolates are handmade, so small variations in look are normal. Product photos are illustrative. Always read ingredient and allergen information before ordering; contact us if you have an allergy.</p>
        <h2>Prices & payment</h2>
        <p>Prices are in Indian Rupees (INR). The price charged is the one confirmed at checkout — prices are always verified by our server. Online payments are processed by Razorpay. Cash on delivery or manual payment is offered only when shown at checkout.</p>
        <h2>Pre-orders</h2>
        <p>Joining the waitlist or registering pre-order interest does not create a purchase and no payment is taken. We will contact you when ordering opens.</p>
        <h2>Orders</h2>
        <p>An order is accepted when we confirm it. We may cancel orders (with a full refund of anything paid) if a product becomes unavailable, a pricing error occurs or we cannot deliver to your address.</p>
        <h2>Liability</h2>
        <p>To the extent permitted by law, our liability for any order is limited to the amount paid for it.</p>
        <h2>Grievances & governing law</h2>
        <p>Grievance officer: [Name — TO BE ADDED], {contact}. These terms are governed by the laws of India; courts at [city — TO BE ADDED] have jurisdiction.</p>
      </>
    ),
  },
  refunds: {
    title: "Refund & cancellation policy",
    updated: "December 2026 (draft)",
    body: (contact) => (
      <>
        <p>Because our products are perishable food items, we can&apos;t accept returns once delivered. But we&apos;ll always make things right if something goes wrong.</p>
        <h2>Cancellations</h2>
        <p>You can cancel before your order is marked “Preparing”. Email {contact} with your order number. [Cancellation window — TO BE CONFIRMED]</p>
        <h2>Damaged, melted or wrong items</h2>
        <p>Contact us within [48 hours — TO BE CONFIRMED] of delivery with your order number and photos. We&apos;ll offer a replacement or refund.</p>
        <h2>Refund timelines</h2>
        <p>Approved refunds for online payments are returned to the original payment method; banks typically take 5–7 working days. [TO BE CONFIRMED with payment provider]</p>
      </>
    ),
  },
  shipping: {
    title: "Shipping & delivery policy",
    updated: "December 2026 (draft)",
    body: (contact) => (
      <>
        <p>We ship within India. [Serviceable areas, courier partners and delivery times — TO BE ADDED before launch.]</p>
        <h2>Shipping charges</h2>
        <p>Any shipping charge is shown in your cart and at checkout before you pay.</p>
        <h2>Heat & chocolate</h2>
        <p>Chocolate is sensitive to heat. We pack carefully [packaging details — TO BE ADDED]; please store your order somewhere cool as soon as it arrives.</p>
        <h2>Questions</h2>
        <p>Contact {contact} with your order number.</p>
      </>
    ),
  },
};
