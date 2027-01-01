/**
 * Synergy Brand Architect - Convex Integration
 * Handles form submissions and dynamic content fetching
 */

async function submitLead(formData) {
    const response = await fetch(`${CONVEX_URL}/api/run/leads/addLead`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            args: {
                name: formData.get("form_name") || formData.get("full_name") || formData.get("name") || "",
                email: formData.get("form_email") || formData.get("email") || "",
                phone: formData.get("form_phone") || formData.get("phone") || "",
                subject: formData.get("form_subject") || formData.get("subject") || "",
                message: formData.get("form_message") || formData.get("message") || "",
                consentGiven: formData.get("dpdp_consent") === "on" || formData.get("dpdp_consent") === "true",
            },
            format: "json"
        }),
    });
    return await response.json();
}

async function subscribeNewsletter(email) {
    const response = await fetch(`${CONVEX_URL}/api/run/subscribers/addSubscriber`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            args: { email, consentGiven: true },
            format: "json"
        }),
    });
    return await response.json();
}

// Global initialization
$(document).ready(function() {
    // Contact / Lead Form Handler (handles #contact_form on /contact and #contact-form on home & /pricing)
    $("#contact_form, #contact-form").on("submit", async function(e) {
        e.preventDefault();
        const $form = $(this);
        const $btn = $form.find("button[type='submit']");
        const $btnLabel = $btn.find(".btn-title, .theme-btn").first();
        const originalText = $btnLabel.length ? $btnLabel.text() : $btn.text();
        
        // Basic validation + DPDP consent check
        const email = $form.find("input[name='form_email'], input[name='email']").val();
        const name = $form.find("input[name='form_name'], input[name='full_name'], input[name='name']").val();
        const message = $form.find("textarea[name='form_message'], textarea[name='message']").val();
        const $consent = $form.find("input[name='dpdp_consent']");

        if (!name || !email || !message) {
            alert("Please fill in your name, email, and message.");
            return;
        }
        if ($consent.length && !$consent.is(":checked")) {
            alert("Please accept the Privacy Notice consent checkbox before submitting.");
            return;
        }

        if ($btnLabel.length) {
            $btnLabel.text("Sending...");
        } else {
            $btn.text("Sending...");
        }
        $btn.prop("disabled", true);
        
        try {
            const formData = new FormData(this);
            const result = await submitLead(formData);
            
            if (result && result.status === "success") {
                alert("Thank you! Your message has been sent successfully.");
                $form[0].reset();
            } else {
                alert("Could not submit your message. Please check your details and try again.");
            }
        } catch (error) {
            console.error("Submission error:", error);
            alert("An error occurred while sending your message. Please try again.");
        } finally {
            if ($btnLabel.length) {
                $btnLabel.text(originalText);
            } else {
                $btn.text(originalText);
            }
            $btn.prop("disabled", false);
        }
    });

    // Newsletter Form Handler (if exists)
    $("#subscribe-form").on("submit", async function(e) {
        e.preventDefault();
        const email = $(this).find("input[type='email']").val();
        if (!email) return;

        try {
            const result = await subscribeNewsletter(email);
            if (result && result.status === "success") {
                alert("Thank you for subscribing!");
                $(this)[0].reset();
            } else {
                alert("Subscription failed. Please enter a valid email and try again.");
            }
        } catch (error) {
            console.error("Newsletter error:", error);
            alert("Subscription failed. Please try again.");
        }
    });
});
