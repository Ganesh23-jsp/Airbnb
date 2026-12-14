print("server pid: " + db.serverStatus().pid);

const MS_PER_DAY = 24 * 60 * 60 * 1000;

print("--- confirmed bookings: expected vs actual night records ---");

db.bookings.find({ status: "confirmed" }).sort({ checkIn: 1 }).forEach((b) => {
    const expected = Math.round((b.checkOut - b.checkIn) / MS_PER_DAY);
    const actual = db.bookingnights.countDocuments({ booking: b._id });

    print(
        b._id + "  " +
        b.checkIn.toISOString().slice(0, 10) + " to " +
        b.checkOut.toISOString().slice(0, 10) +
        "  expected " + expected +
        "  actual " + actual +
        (expected === actual ? "  OK" : "  MISMATCH")
    );
});

print("--- night records whose booking is not confirmed (orphans) ---");

db.bookingnights.find().forEach((n) => {
    const b = db.bookings.findOne({ _id: n.booking });

    if (!b || b.status !== "confirmed") {
        print(
            n._id + "  date " + n.date.toISOString().slice(0, 10) +
            "  booking " + n.booking +
            "  booking status " + (b ? b.status : "MISSING")
        );
    }
});