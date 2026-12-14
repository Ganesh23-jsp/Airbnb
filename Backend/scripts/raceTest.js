const token = process.env.RACE_TOKEN;
const propertyId = "6b1e6782187edb376ffadcf1";

if (!token) {
    console.error("Set RACE_TOKEN first");
    process.exit(1);
}

const book = async (label) => {
    const res = await fetch("http://localhost:3000/api/bookings", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
            propertyId,
            checkIn: "2027-03-10",
            checkOut: "2027-03-12"
        })
    });

    const body = await res.json();
    console.log(label, res.status, body.message, body.booking?._id ?? "");
};

await Promise.all(
    Array.from({ length: 8 }, (_, i) => book(`request ${i + 1}:`))
);