print("server pid: " + db.serverStatus().pid);

const propertyId = ObjectId("6b1e6782187edb376ffadcf1");

print("bookings starting 2027-03-10:");
printjson(
    db.bookings.find({
        property: propertyId,
        checkIn: ISODate("2027-03-10T00:00:00Z")
    }).toArray()
);

print("night records 2027-03-10 and 2027-03-11:");
printjson(
    db.bookingnights.find({
        property: propertyId,
        date: {
            $gte: ISODate("2027-03-10T00:00:00Z"),
            $lt: ISODate("2027-03-12T00:00:00Z")
        }
    }).toArray()
);