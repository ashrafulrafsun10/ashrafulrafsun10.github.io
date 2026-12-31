// =========================================
// THEME TOGGLE
// =========================================

const themeToggle = document.getElementById("themeToggle");


// Load saved theme

const savedTheme = localStorage.getItem("portfolio-theme");

if (savedTheme === "dark") {

    document.body.classList.add("dark-mode");

    themeToggle.textContent = "☀";

}


// Toggle theme

themeToggle.addEventListener("click", () => {

    document.body.classList.toggle("dark-mode");

    const isDark =
        document.body.classList.contains("dark-mode");

    themeToggle.textContent =
        isDark ? "☀" : "☾";

    localStorage.setItem(
        "portfolio-theme",
        isDark ? "dark" : "light"
    );

});

// =========================================
// SUPABASE CERTIFICATES
// =========================================

const SUPABASE_URL = "https://bxtncppilxvugutsbgcx.supabase.co";

const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_CVjBSOOGWsX1MXydyVJtsQ_A7hjOQx1";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
);

async function loadCertificates() {
    const container = document.getElementById("dynamic-certificates");

    if (!container) return;

    const { data, error } = await supabaseClient
        .from("certificates")
        .select("*")
        .eq("published", true)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: false });

    if (error) {
        console.error("Certificate loading failed:", error);
        return;
    }

    data.forEach((certificate, index) => {
        const card = document.createElement("div");
        card.className = "certificate-card";

        const number = document.createElement("span");
        number.className = "certificate-number";
        number.textContent = String(index + 5).padStart(2, "0");

        const content = document.createElement("div");
        content.className = "certificate-content";

        const title = document.createElement("h3");
        title.textContent = certificate.title || "";

        const provider = document.createElement("p");
        provider.className = "certificate-provider";
        provider.textContent = certificate.category || "";

        const description = document.createElement("p");
        description.textContent = certificate.description || "";

        content.append(title, provider, description);

        if (certificate.url) {
            const link = document.createElement("a");
            link.href = certificate.url;
            link.textContent = "View Certificate";
            link.target = "_blank";
            link.rel = "noopener noreferrer";
            content.appendChild(link);
        }

        card.append(number, content);
        container.appendChild(card);
    });
}

loadCertificates();
