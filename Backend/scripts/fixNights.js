print("server pid: " + db.serverStatus().pid);

const MS_PER_DAY = 24 * 60 * 60 * 1000;

// Part 1: delete exactly the two orphan records we agreed on
const orphanResult = db.bookingnights.deleteMany({
    _id: {
        $in: [
            ObjectId("6b1ed356b66cf4d8d631c79d"),
            ObjectId("6b1ed356b66cf4d8d631c79e")
        ]
    },
    booking: ObjectId("6b1ed356b66cf4d8d631c79c")
});

print("orphan records deleted: " + orphanResult.deletedCount);

// Part 2: add the missing night records for confirmed bookings
let totalAdded = 0;

db.bookings.find({ status: "confirmed" }).forEach((b) => {
    const existing = new Set(
        db.bookingnights
            .find({ booking: b._id })
            .toArray()
            .map((n) => n.date.getTime())
    );

    const missing = [];

    for (let t = b.checkIn.getTime(); t < b.checkOut.getTime(); t += MS_PER_DAY) {
        if (!existing.has(t)) {
            missing.push({
                property: b.property,
                booking: b._id,
                date: new Date(t)
            });
        }
    }

    if (missing.length === 0) {
        print(b._id + "  nothing to add");
        return;
    }

    try {
        db.bookingnights.insertMany(missing);
        totalAdded += missing.length;
        print(b._id + "  added " + missing.length + " night record(s)");
    } catch (e) {
        print(b._id + "  FAILED: " + e.message);
    }
});

print("night records added in total: " + totalAdded);