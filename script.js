alert("JavaScript is working!");
function showLogin() {
    document.getElementById("login").scrollIntoView({
        behavior: "smooth",
        block: "center"
    });
}

function showDonate() {
    alert("Thank you for your kindness! Donation module is coming soon.");
}

function showNGO() {
    alert("Welcome NGO! NGO registration and verification module is coming soon.");
}

console.log("HopeBridge website loaded successfully!");

// MONEY DONATION SELECTION

let selectedDonationType = "";

function selectMoneyDonation(type) {

    selectedDonationType = type;

    document.getElementById("money-form").style.display = "block";
    document.getElementById("physical-form").style.display = "none";

    let title = document.getElementById("money-title");
    let info = document.getElementById("verification-info");

    if (type === "below") {

        title.innerText = "Donation Below ₹500";

        info.innerHTML =
            "✅ Under our platform rule, donations below ₹500 do not require Aadhaar verification.";

    } else {

        title.innerText = "Donation ₹500 or Above";

        info.innerHTML =
            "🔐 Identity verification through an authorized provider will be required before proceeding, subject to applicable legal requirements.";

    }

    document.getElementById("money-form").scrollIntoView({
        behavior: "smooth"
    });
}


// PHYSICAL DONATION SELECTION

function selectPhysicalDonation() {

    document.getElementById("physical-form").style.display = "block";
    document.getElementById("money-form").style.display = "none";

    document.getElementById("physical-form").scrollIntoView({
        behavior: "smooth"
    });

}


// DONATION FORM VALIDATION


async function submitMoneyDonation() {
    const name = document.getElementById("donor-name").value.trim();
    const mobile = document.getElementById("donor-mobile").value.trim();
    const amount = Number(document.getElementById("donation-amount").value);
    const message = document.getElementById("donation-message");

    if (!name || !/^[6-9]\d{9}$/.test(mobile) ||
        !Number.isFinite(amount) || amount <= 0) {
        message.innerText = "Please enter valid name, mobile number and amount.";
        return;
    }

    if (selectedDonationType === "below" && amount >= 500) {
        message.innerText = "Please enter an amount below ₹500.";
        return;
    }

    if (selectedDonationType === "above" && amount < 500) {
        message.innerText = "Please enter ₹500 or more.";
        return;
    }

    if (selectedDonationType === "above") {
        message.innerText =
            "Authorized identity verification is not connected yet.";
        return;
    }

    try {
        const { data: userData, error: userError } =
            await supabaseClient.auth.getUser();

        if (userError || !userData.user) {
            message.innerText = "Please login before making a donation.";
            return;
        }

        const trackingId =
            "DTD-" + Date.now() + "-" +
            Math.floor(Math.random() * 1000);

        const { error } = await supabaseClient
            .from("donations")
            .insert({
                tracking_id: trackingId,
                donor_id: userData.user.id,
                donation_type: "money",
                amount: amount,
                status: "pending_payment"
                
            });

        if (error) throw error;

        message.innerText =
            "Donation details saved successfully! Your Tracking ID: " +
            trackingId +
            ". Payment is not yet completed.";

        document.getElementById("donation-amount").value = "";

    } catch (error) {
        message.innerText = "Donation Error: " + error.message;
    }
}


// ==================================
// DONATION TO DISTRIBUTION
// SUPABASE CONNECTION
// ==================================

const SUPABASE_URL = "https://selliecsrjevkfnbadwp.supabase.co";
const SUPABASE_KEY = "sb_publishable_aAhvT_FjZD68usoyT0H2Xg_6v0aGxc6";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

console.log("Supabase connection initialized!");
// Test Supabase connection
supabaseClient.auth.getSession()
    .then(({ data, error }) => {
        if (error) {
            alert("Connection Error: " + error.message);
        } else {
            alert("Supabase is connected successfully!");
        }
    });
// DONOR SIGNUP WITH SUPABASE

document.getElementById("signup-form").addEventListener("submit", async function(event) {
    event.preventDefault();

    const name = document.getElementById("signup-name").value.trim();
    const mobile = document.getElementById("signup-mobile").value.trim();
    const email = document.getElementById("signup-email").value.trim();
    const password = document.getElementById("signup-password").value;
    const message = document.getElementById("signup-message");

    if (!/^[6-9]\d{9}$/.test(mobile)) {
        message.innerText = "Please enter a valid 10-digit mobile number.";
        return;
    }

    message.innerText = "Creating your account...";

    try {
        const { data, error } = await supabaseClient.auth.signUp({
            email: email,
            password: password,
            options: {
                data: {
                    full_name: name,
                    mobile: mobile
                }
            }
        });

        if (error) throw error;

        message.innerText = "Registration successful! Please check your email for confirmation.";

        document.getElementById("signup-form").reset();

    } catch (error) {
        message.innerText = "Signup Error: " + error.message;
    }
});


// DONOR LOGIN WITH SUPABASE


document.getElementById("login-form").addEventListener("submit", async function(event) {
    event.preventDefault();

    const email = document.getElementById("login-email").value.trim();
    const password = document.getElementById("login-password").value;
    const message = document.getElementById("login-message");

    message.innerText = "Logging in...";

    try {
        const { data, error } = await supabaseClient.auth.signInWithPassword({
            email: email,
            password: password
        });

        if (error) throw error;

        const userId = data.user.id;

        // Check user role
        const { data: profile, error: profileError } = await supabaseClient
            .from("profiles")
            .select("role")
            .eq("id", userId)
            .single();

        if (profileError) throw profileError;

        // Hide all dashboards
        document.getElementById("dashboard").style.display = "none";
        document.getElementById("admin-dashboard").style.display = "none";
        document.getElementById("ngo-dashboard").style.display = "none";
        document.getElementById("login").style.display = "none";

        // ADMIN LOGIN
        if (profile.role === "admin") {
            document.getElementById("admin-dashboard").style.display = "block";

            document.getElementById("admin-dashboard").scrollIntoView({
                behavior: "smooth"
            });
          
        }

        // CHECK NGO ACCOUNT
        else {
            const { data: ngo, error: ngoError } = await supabaseClient
                .from("ngos")
                .select("ngo_name, verification_status")
                .eq("owner_id", userId)
                .maybeSingle();

            if (ngoError) throw ngoError;

            // NGO ACCOUNT FOUND
            if (ngo) {

                if (ngo.verification_status !== "approved") {
                    await supabaseClient.auth.signOut();

                    document.getElementById("login").style.display = "block";

                    message.innerText =
                        "NGO access denied. Your verification status is: " +
                        ngo.verification_status +
                        ". Please wait for Admin approval.";

                    document.getElementById("login").scrollIntoView({
                        behavior: "smooth"
                    });

                    return;
                }

                // APPROVED NGO LOGIN
                document.getElementById("ngo-dashboard-name").innerText =
                    "NGO Name: " + ngo.ngo_name;

                document.getElementById("ngo-dashboard-status").innerText =
                    "Approved";

                document.getElementById("ngo-dashboard").style.display = "block";

                document.getElementById("ngo-dashboard").scrollIntoView({
                    behavior: "smooth"
                });
              document.getElementById("ngo-dashboard").style.display = "block";

document.getElementById("ngo-dashboard").scrollIntoView({
    behavior: "smooth"
});

loadNGODonations();
            }

            // DONOR LOGIN
            else {
                document.getElementById("dashboard-email").innerText =
                    "Logged in as: " + data.user.email;

                document.getElementById("dashboard").style.display = "block";

                document.getElementById("dashboard").scrollIntoView({
                    behavior: "smooth"
                });
              loadDonorDonations();
            }
        }

        message.innerText = "";

    } catch (error) {
        document.getElementById("login").style.display = "block";
        message.innerText = "Login Error: " + error.message;
    }
});


// DONOR LOGOUT


async function loadDonorDonations() {
    const list = document.getElementById("donor-donation-list");

    list.innerText = "Loading your donations...";

    try {
        const { data: userData, error: userError } =
            await supabaseClient.auth.getUser();

        if (userError) throw userError;

        if (!userData.user) {
            list.innerText = "Please login first.";
            return;
        }

        const { data, error } = await supabaseClient
            .from("donations")
            .select("id, tracking_id, donation_type, amount, status, created_at")
            .eq("donor_id", userData.user.id)
            .order("created_at", { ascending: false });

        if (error) throw error;

        list.innerHTML = "";

        if (!data || data.length === 0) {
            list.innerText = "You have not made any donations yet.";
            return;
        }

        for (const donation of data) {
            const card = document.createElement("div");

            card.style.border = "1px solid #ccc";
            card.style.padding = "15px";
            card.style.margin = "12px 0";
            card.style.borderRadius = "10px";

            const details = document.createElement("p");

            details.innerText =
                "Tracking ID: " + (donation.tracking_id || "N/A") +
                "\nDonation Type: " + (donation.donation_type || "N/A") +
                "\nAmount: ₹" + (donation.amount ?? "N/A") +
                "\nStatus: " + (donation.status || "N/A") +
                "\nDate: " +
                (donation.created_at
                    ? new Date(donation.created_at).toLocaleDateString()
                    : "N/A");

            card.appendChild(details);

            const heading = document.createElement("h4");
          heading.style.color = "red";
            heading.innerText = "Distribution Updates";
            card.appendChild(heading);

            const updatesList = document.createElement("div");
            updatesList.innerText = "Loading updates...";
            card.appendChild(updatesList);

            list.appendChild(card);

            const { data: updates, error: updateError } =
                await supabaseClient
                    .from("distribution_updates")
                    .select("status, description, proof_url, created_at")
                    .eq("donation_id", donation.id)
                    .order("created_at", { ascending: false });

            if (updateError) {
                updatesList.innerText =
                    "Update Loading Error: " + updateError.message;
                continue;
            }

            updatesList.innerHTML = "";

            if (!updates || updates.length === 0) {
                updatesList.innerText =
                    "No distribution updates yet.";
                continue;
            }

            updates.forEach(function(update) {
                const updateCard = document.createElement("div");

                updateCard.style.background = "#f3f3f3";
                updateCard.style.padding = "10px";
                updateCard.style.margin = "8px 0";
                updateCard.style.borderRadius = "8px";

                updateCard.innerText =
                    "Status: " + (update.status || "N/A") +
                    "\nDescription: " + (update.description || "N/A") +
                    "\nDate: " +
                    (update.created_at
                        ? new Date(update.created_at).toLocaleString()
                        : "N/A") +
                    "\nProof URL: " + (update.proof_url || "Not uploaded");

                updatesList.appendChild(updateCard);
            });
        }

    } catch (error) {
        list.innerText = "Donation Loading Error: " + error.message;
    }
}



// NGO SIGNUP
document.getElementById("ngo-signup-form").addEventListener("submit", async function(event) {
    event.preventDefault();

    const message = document.getElementById("ngo-signup-message");
    message.innerText = "Registering your NGO...";

    const ngoName = document.getElementById("ngo-name").value.trim();
    const regNumber = document.getElementById("ngo-reg-number").value.trim();
    const contactPerson = document.getElementById("ngo-contact").value.trim();
    const mobile = document.getElementById("ngo-mobile").value.trim();
    const email = document.getElementById("ngo-email").value.trim();
    const password = document.getElementById("ngo-password").value;
    const address = document.getElementById("ngo-address").value.trim();

    try {
        const { data, error } = await supabaseClient.auth.signUp({
            email: email,
            password: password,
            options: {
                data: {
                    account_type: "ngo",
                    ngo_name: ngoName,
                    registration_number: regNumber,
                    contact_person: contactPerson,
                    mobile: mobile,
                    address: address,
                    full_name: contactPerson
                }
            }
        });

        if (error) throw error;

        document.getElementById("ngo-signup-form").reset();

        message.innerText =
            "NGO registration submitted! Please check your email for confirmation. Your NGO verification status is Pending Admin Approval.";

    } catch (error) {
        message.innerText = "Registration Error: " + error.message;
    }
});

// =================================
// ADMIN: NGO VERIFICATION SYSTEM
// =================================

async function loadNGOs() {
    const list = document.getElementById("admin-ngo-list");

    list.innerHTML = "Loading NGO records...";

    try {
        const { data, error } = await supabaseClient
            .from("ngos")
            .select("id, ngo_name, registration_number, contact_person, mobile, email, address, verification_status, created_at")
            .order("created_at", { ascending: false });

        if (error) throw error;

        list.innerHTML = "";

        if (!data || data.length === 0) {
            list.innerText = "No NGO registrations found.";
            return;
        }

        data.forEach(function(ngo) {
            const card = document.createElement("div");
            card.style.border = "1px solid #ccc";
            card.style.padding = "15px";
            card.style.margin = "12px 0";
            card.style.borderRadius = "10px";

            const details = document.createElement("div");

            details.innerText =
                "NGO Name: " + (ngo.ngo_name || "N/A") +
                "\nRegistration Number: " + (ngo.registration_number || "N/A") +
                "\nContact Person: " + (ngo.contact_person || "N/A") +
                "\nMobile: " + (ngo.mobile || "N/A") +
                "\nEmail: " + (ngo.email || "N/A") +
                "\nAddress: " + (ngo.address || "N/A") +
                "\nStatus: " + (ngo.verification_status || "N/A");

            card.appendChild(details);

            if (ngo.verification_status === "pending") {
                const approveButton = document.createElement("button");
                approveButton.innerText = "Approve NGO";
                approveButton.type = "button";
                approveButton.onclick = function() {
                    updateNGOStatus(ngo.id, "approved");
                };

                const rejectButton = document.createElement("button");
                rejectButton.innerText = "Reject NGO";
                rejectButton.type = "button";
                rejectButton.style.marginLeft = "8px";
                rejectButton.onclick = function() {
                    updateNGOStatus(ngo.id, "rejected");
                };

                card.appendChild(approveButton);
                card.appendChild(rejectButton);
            }

            list.appendChild(card);
        });

    } catch (error) {
        list.innerText = "NGO Loading Error: " + error.message;
    }
}


// APPROVE OR REJECT NGO

async function updateNGOStatus(ngoId, newStatus) {

    try {
        const { error } = await supabaseClient
            .from("ngos")
            .update({
                verification_status: newStatus
            })
            .eq("id", ngoId);

        if (error) throw error;

        alert("NGO status successfully updated to " + newStatus + "!");

        await loadNGOs();

    } catch (error) {
        alert("NGO Update Error: " + error.message);
    }
}

// ADMIN: LOAD ALL DONATIONS
async function loadAllDonations() {
    const list = document.getElementById("admin-donation-list");

    list.innerText = "Loading donations...";

    try {
        const { data, error } = await supabaseClient
            .from("donations")
            .select("tracking_id, donor_id, donation_type, amount, status, created_at")
            .order("created_at", { ascending: false });

        if (error) throw error;

        list.innerHTML = "";

        if (!data || data.length === 0) {
            list.innerText = "No donations found.";
            return;
        }

        data.forEach(function(donation) {
            const card = document.createElement("div");

            card.style.border = "1px solid #ccc";
            card.style.padding = "15px";
            card.style.margin = "12px 0";
            card.style.borderRadius = "10px";

            const details = document.createElement("p");

            details.innerText =
                "TEST Tracking ID: " + (donation.tracking_id || "N/A") +
                "\nDonor ID: " + (donation.donor_id || "N/A") +
                "\nDonation Type: " + (donation.donation_type || "N/A") +
                "\nAmount: ₹" + (donation.amount ?? "N/A") +
                "\nStatus: " + (donation.status || "N/A") +
                "\nDate: " +
                (donation.created_at
                    ? new Date(donation.created_at).toLocaleDateString()
                    : "N/A");

            card.appendChild(details);

// Status dropdown
const statusSelect = document.createElement("select");

["Submitted", "Received", "Processing", "Distributed"].forEach(function(status) {
    const option = document.createElement("option");
    option.value = status;
    option.textContent = status;

    if (status === donation.status) {
        option.selected = true;
    }

    statusSelect.appendChild(option);
});

card.appendChild(statusSelect);

// Update button
const updateButton = document.createElement("button");
updateButton.type = "button";
updateButton.innerText = "Update Status";

updateButton.onclick = function() {
    updateDonationStatus(
        donation.tracking_id,
        statusSelect.value
    );
};

card.appendChild(updateButton);
list.appendChild(card);
        });

    } catch (error) {
        list.innerText = "Donation Loading Error: " + error.message;
    }
}

async function updateDonationStatus(trackingId, newStatus) {
    try {
        const { error } = await supabaseClient
            .from("donations")
            .update({ status: newStatus })
            .eq("tracking_id", trackingId);

        if (error) throw error;

        alert("Donation status updated to " + newStatus);

        await loadAllDonations();

    } catch (error) {
        alert("Status Update Error: " + error.message);
    }
}

async function loadNGODonations() {
    const list = document.getElementById("ngo-donation-list");

    list.innerText = "Loading assigned donations...";

    try {
        const { data: userData, error: userError } =
            await supabaseClient.auth.getUser();

        if (userError) throw userError;

        if (!userData.user) {
            list.innerText = "Please login first.";
            return;
        }

        const { data: ngo, error: ngoError } = await supabaseClient
            .from("ngos")
            .select("id")
            .eq("owner_id", userData.user.id)
            .eq("verification_status", "approved")
            .maybeSingle();

        if (ngoError) throw ngoError;

        if (!ngo) {
            list.innerText = "Your NGO is not approved yet.";
            return;
        }

        const { data, error } = await supabaseClient
            .from("donations")
            .select("tracking_id, donation_type, amount, status, created_at")
            .eq("ngo_id", ngo.id)
            .order("created_at", { ascending: false });

        if (error) throw error;

        list.innerHTML = "";

        if (!data || data.length === 0) {
            list.innerText = "No donations assigned to your NGO yet.";
            return;
        }

        data.forEach(function(donation) {
            const card = document.createElement("div");
            card.style.border = "1px solid #ccc";
            card.style.padding = "15px";
            card.style.margin = "12px 0";
            card.style.borderRadius = "10px";

            card.innerText =
                "Tracking ID: " + (donation.tracking_id || "N/A") +
                "\nType: " + (donation.donation_type || "N/A") +
                "\nAmount: ₹" + (donation.amount ?? "N/A") +
                "\nStatus: " + (donation.status || "N/A") +
                "\nDate: " +
                (donation.created_at
                    ? new Date(donation.created_at).toLocaleDateString()
                    : "N/A");

            list.appendChild(card);
        });

    } catch (error) {
        list.innerText = "NGO Donation Error: " + error.message;
    }
}

// NGO: SUBMIT DISTRIBUTION UPDATE
document.getElementById("distribution-update-form").addEventListener("submit", async function(event) {
    event.preventDefault();

    const message = document.getElementById("distribution-update-message");
    const trackingId = document.getElementById("distribution-tracking-id").value.trim();
    const status = document.getElementById("distribution-status").value;
    const description = document.getElementById("distribution-description").value.trim();
    const proofUrl = document.getElementById("distribution-proof-url").value.trim();

    message.innerText = "Submitting update...";

    try {
        const { data: userData, error: userError } =
            await supabaseClient.auth.getUser();

        if (userError) throw userError;
        if (!userData.user) throw new Error("Please login first.");

        const { data: ngo, error: ngoError } = await supabaseClient
            .from("ngos")
            .select("id")
            .eq("owner_id", userData.user.id)
            .eq("verification_status", "approved")
            .maybeSingle();

        if (ngoError) throw ngoError;
        if (!ngo) throw new Error("Approved NGO account not found.");

        const { data: donation, error: donationError } = await supabaseClient
            .from("donations")
            .select("id")
            .eq("tracking_id", trackingId)
            .eq("ngo_id", ngo.id)
            .maybeSingle();

        if (donationError) throw donationError;
        if (!donation) {
            throw new Error("Donation not found or not assigned to your NGO.");
        }

        const { error: insertError } = await supabaseClient
            .from("distribution_updates")
            .insert({
                donation_id: donation.id,
                updated_by: userData.user.id,
                status: status,
                description: description,
                proof_url: proofUrl || null
            });

        if (insertError) throw insertError;
      // Update main donation status for donor tracking
// Convert NGO status into database-approved status
let donationStatus;

if (status === "Received") {
    donationStatus = "assigned";
} else if (status === "Processing") {
    donationStatus = "in_transit";
} else if (status === "Distributed") {
    donationStatus = "distributed";
}

const { error: statusError } = await supabaseClient
    .from("donations")
    .update({ status: donationStatus })
    .eq("id", donation.id)
    .eq("ngo_id", ngo.id);

if (statusError) throw statusError;

        message.innerText = "Distribution update submitted successfully!";
        document.getElementById("distribution-update-form").reset();

    } catch (error) {
        message.innerText = "Update Error: " + error.message;
    }
});

async function loadDonorDonations() {
    const list = document.getElementById("donor-donation-list");

    list.innerText = "Loading your donations...";

    try {
        const { data: userData, error: userError } =
            await supabaseClient.auth.getUser();

        if (userError) throw userError;

        if (!userData.user) {
            list.innerText = "Please login first.";
            return;
        }

        const { data, error } = await supabaseClient
            .from("donations")
            .select("id, tracking_id, donation_type, amount, status, created_at")
            .eq("donor_id", userData.user.id)
            .order("created_at", { ascending: false });

        if (error) throw error;

        list.innerHTML = "";

        if (!data || data.length === 0) {
            list.innerText = "You have not made any donations yet.";
            return;
        }

        data.forEach(function(donation) {
            const card = document.createElement("div");

            card.style.border = "1px solid #ccc";
            card.style.padding = "15px";
            card.style.margin = "12px 0";
            card.style.borderRadius = "10px";

            card.innerText =
                "Tracking ID: " + (donation.tracking_id || "N/A") +
                "\nDonation Type: " + (donation.donation_type || "N/A") +
                "\nAmount: ₹" + (donation.amount ?? "N/A") +
                "\nStatus: " + (donation.status || "N/A") +
                "\nDate: " +
                (donation.created_at
                    ? new Date(donation.created_at).toLocaleDateString()
                    : "N/A");

            list.appendChild(card);
        });

    } catch (error) {
        list.innerText = "Donation Loading Error: " + error.message;
    }
}
/* MEET OUR TEAM */
.team-section {
    padding: 50px 20px;
    text-align: center;
    background: #f4f7fb;
}

.team-section h2 {
    color: #123456;
    margin-bottom: 10px;
}

.team-container {
    display: flex;
    justify-content: center;
    flex-wrap: wrap;
    gap: 25px;
    margin-top: 30px;
}

.team-card {
    background: white;
    width: 250px;
    padding: 25px 15px;
    border-radius: 15px;
    box-shadow: 0 4px 15px rgba(0,0,0,0.1);
}

.team-card img,
.team-placeholder {
    width: 120px;
    height: 120px;
    border-radius: 50%;
    object-fit: cover;
    margin: auto;
}

.team-placeholder {
    display: flex;
    align-items: center;
    justify-content: center;
    background: #123456;
    color: white;
    font-size: 30px;
    font-weight: bold;
}

.team-card h3 {
    margin: 15px 0 5px;
}

.team-card h4 {
    color: #1677c8;
    margin: 5px 0;
}