import { addDaysISO, diffNights, roundCurrency, todayISO } from '../utils/formatters';
import { calculateInvoiceTotals } from '../utils/gstEngine';

export const ROLES = [
  'Super Admin',
  'Hotel Owner',
  'Hotel Manager',
  'Receptionist',
  'Billing Operator',
  'Restaurant Cashier',
  'Kitchen Staff',
  'Housekeeping Staff',
  'Accountant',
  'Inventory Manager',
];

export const ROOM_CATEGORIES = [
  { id: 'cat-std', name: 'Standard Room', baseTariff: 2800, weekendTariff: 3300, extraPerson: 600, maxOccupancy: 2, bedType: 'Queen Bed', gstRate: 12 },
  { id: 'cat-dlx', name: 'Deluxe Room', baseTariff: 4200, weekendTariff: 4900, extraPerson: 800, maxOccupancy: 2, bedType: 'King Bed', gstRate: 12 },
  { id: 'cat-exec', name: 'Executive Room', baseTariff: 5800, weekendTariff: 6600, extraPerson: 1000, maxOccupancy: 3, bedType: 'King Bed', gstRate: 12 },
  { id: 'cat-prem', name: 'Premium Room', baseTariff: 7200, weekendTariff: 8200, extraPerson: 1200, maxOccupancy: 3, bedType: 'King Bed + Sofa', gstRate: 12 },
  { id: 'cat-suite', name: 'Suite Room', baseTariff: 11500, weekendTariff: 13500, extraPerson: 1500, maxOccupancy: 4, bedType: 'Master King + Living', gstRate: 18 },
  { id: 'cat-fam', name: 'Family Room', baseTariff: 6800, weekendTariff: 7800, extraPerson: 900, maxOccupancy: 5, bedType: '2 Queen Beds', gstRate: 12 },
  { id: 'cat-dorm', name: 'Dormitory', baseTariff: 1100, weekendTariff: 1300, extraPerson: 0, maxOccupancy: 6, bedType: '6 Bunk Beds', gstRate: 12 },
];

export const ROOM_STATUSES = [
  'Available',
  'Occupied',
  'Reserved',
  'Cleaning Required',
  'Cleaning in Progress',
  'Maintenance',
  'Inspection Required',
];

const FIRST_NAMES = [
  'Aarav', 'Vivaan', 'Aditya', 'Vihaan', 'Arjun', 'Sai', 'Reyansh', 'Ayaan', 'Krishna', 'Ishaan',
  'Ananya', 'Diya', 'Saanvi', 'Aadhya', 'Pari', 'Myra', 'Riya', 'Kavya', 'Neha', 'Priya',
  'Rohan', 'Karthik', 'Siddharth', 'Vikram', 'Rahul', 'Amit', 'Suresh', 'Rajesh', 'Manish', 'Deepak',
  'Meera', 'Sneha', 'Pooja', 'Divya', 'Nandini', 'Shruti', 'Swati', 'Lakshmi', 'Sunita', 'Anjali',
];

const LAST_NAMES = [
  'Sharma', 'Verma', 'Patel', 'Reddy', 'Nair', 'Iyer', 'Kulkarni', 'Deshmukh', 'Gupta', 'Agarwal',
  'Singh', 'Choudhary', 'Joshi', 'Mehta', 'Shah', 'Bhat', 'Rao', 'Menon', 'Pillai', 'Malhotra',
];

const CITIES = [
  'Bengaluru', 'Mumbai', 'New Delhi', 'Hyderabad', 'Chennai', 'Pune', 'Kolkata', 'Ahmedabad', 'Jaipur', 'Kochi',
];

const COMPANIES = [
  { name: 'Infosys Consulting Ltd.', gstin: '29AABCI1234K1Z2' },
  { name: 'Tata Digital Services Pvt. Ltd.', gstin: '27AABCT5678L1Z9' },
  { name: 'Wipro Enterprise Solutions', gstin: '29AABCW9012M1Z4' },
  { name: 'Reliance Retail Ventures', gstin: '27AABCR3456N1Z7' },
  { name: 'Zoho Corp India', gstin: '33AABCZ7890P1Z1' },
  { name: 'Mahindra Logistics Ltd.', gstin: '27AABCM2345Q1Z6' },
];

const MENU_ITEMS_SEED = [
  // Breakfast (9)
  ['Idli Sambar (3 Pcs)', 'Breakfast', 120, 'Veg', 5],
  ['Masala Dosa', 'Breakfast', 160, 'Veg', 5],
  ['Poha with Sev', 'Breakfast', 110, 'Veg', 5],
  ['Aloo Paratha with Curd', 'Breakfast', 150, 'Veg', 5],
  ['Chole Bhature', 'Breakfast', 190, 'Veg', 5],
  ['Continental Egg Platter', 'Breakfast', 240, 'Non-Veg', 5],
  ['Cheese Omelette & Toast', 'Breakfast', 180, 'Non-Veg', 5],
  ['Pancakes with Maple Syrup', 'Breakfast', 210, 'Veg', 5],
  ['Fresh Fruit Bowl', 'Breakfast', 170, 'Veg', 5],
  // South Indian (9)
  ['Ghee Roast Dosa', 'South Indian', 195, 'Veg', 5],
  ['Medu Vada (2 Pcs)', 'South Indian', 130, 'Veg', 5],
  ['Rava Kesari', 'South Indian', 110, 'Veg', 5],
  ['Curd Rice with Pickle', 'South Indian', 150, 'Veg', 5],
  ['Chettinad Chicken Curry', 'South Indian', 340, 'Non-Veg', 5],
  ['Malabar Parotta (2 Pcs)', 'South Indian', 120, 'Veg', 5],
  ['Appam with Veg Stew', 'South Indian', 220, 'Veg', 5],
  ['Mysore Pak', 'South Indian', 130, 'Veg', 5],
  ['Filter Coffee', 'South Indian', 75, 'Veg', 5],
  // North Indian (9)
  ['Paneer Butter Masala', 'North Indian', 310, 'Veg', 5],
  ['Dal Makhani', 'North Indian', 270, 'Veg', 5],
  ['Butter Chicken', 'North Indian', 380, 'Non-Veg', 5],
  ['Kadai Paneer', 'North Indian', 300, 'Veg', 5],
  ['Palak Paneer', 'North Indian', 290, 'Veg', 5],
  ['Mutton Rogan Josh', 'North Indian', 440, 'Non-Veg', 5],
  ['Butter Naan', 'North Indian', 65, 'Veg', 5],
  ['Garlic Naan', 'North Indian', 85, 'Veg', 5],
  ['Tandoori Roti', 'North Indian', 45, 'Veg', 5],
  // Chinese (9)
  ['Veg Hakka Noodles', 'Chinese', 230, 'Veg', 5],
  ['Chicken Schezwan Noodles', 'Chinese', 280, 'Non-Veg', 5],
  ['Veg Fried Rice', 'Chinese', 220, 'Veg', 5],
  ['Egg Fried Rice', 'Chinese', 240, 'Non-Veg', 5],
  ['Gobi Manchurian', 'Chinese', 210, 'Veg', 5],
  ['Chilli Chicken Dry', 'Chinese', 310, 'Non-Veg', 5],
  ['Chilli Paneer Gravy', 'Chinese', 280, 'Veg', 5],
  ['Hot & Sour Soup', 'Chinese', 150, 'Veg', 5],
  ['Sweet Corn Chicken Soup', 'Chinese', 175, 'Non-Veg', 5],
  // Starters (9)
  ['Paneer Tikka', 'Starters', 290, 'Veg', 5],
  ['Hara Bhara Kabab', 'Starters', 240, 'Veg', 5],
  ['Crispy Corn', 'Starters', 220, 'Veg', 5],
  ['Tandoori Chicken (Half)', 'Starters', 350, 'Non-Veg', 5],
  ['Chicken Tikka', 'Starters', 330, 'Non-Veg', 5],
  ['Fish Amritsari', 'Starters', 390, 'Non-Veg', 5],
  ['Mutton Seekh Kabab', 'Starters', 410, 'Non-Veg', 5],
  ['French Fries', 'Starters', 140, 'Veg', 5],
  ['Masala Papad', 'Starters', 80, 'Veg', 5],
  // Main Course (9)
  ['Veg Kolhapuri', 'Main Course', 280, 'Veg', 5],
  ['Malai Kofta', 'Main Course', 310, 'Veg', 5],
  ['Jeera Rice', 'Main Course', 180, 'Veg', 5],
  ['Steamed Basmati Rice', 'Main Course', 150, 'Veg', 5],
  ['Chicken Tikka Masala', 'Main Course', 370, 'Non-Veg', 5],
  ['Fish Curry Goan Style', 'Main Course', 410, 'Non-Veg', 5],
  ['Grilled Chicken Steak', 'Main Course', 430, 'Non-Veg', 5],
  ['Penne Alfredo Pasta', 'Main Course', 320, 'Veg', 5],
  ['Executive Veg Thali', 'Main Course', 350, 'Veg', 5],
  // Biryani (9)
  ['Hyderabadi Veg Dum Biryani', 'Biryani', 270, 'Veg', 5],
  ['Paneer Tikka Biryani', 'Biryani', 310, 'Veg', 5],
  ['Hyderabadi Chicken Dum Biryani', 'Biryani', 350, 'Non-Veg', 5],
  ['Mutton Dum Biryani', 'Biryani', 440, 'Non-Veg', 5],
  ['Egg Biryani', 'Biryani', 280, 'Non-Veg', 5],
  ['Prawns Biryani', 'Biryani', 460, 'Non-Veg', 5],
  ['Chicken 65 Biryani', 'Biryani', 370, 'Non-Veg', 5],
  ['Lucknowi Veg Pulao', 'Biryani', 250, 'Veg', 5],
  ['Raita & Salan Combo', 'Biryani', 70, 'Veg', 5],
  // Beverages (9)
  ['Masala Chai', 'Beverages', 60, 'Veg', 5],
  ['Fresh Lime Soda', 'Beverages', 95, 'Veg', 5],
  ['Mango Lassi', 'Beverages', 140, 'Veg', 5],
  ['Sweet Lassi', 'Beverages', 120, 'Veg', 5],
  ['Cold Coffee with Ice Cream', 'Beverages', 175, 'Veg', 5],
  ['Fresh Watermelon Juice', 'Beverages', 130, 'Veg', 5],
  ['Virgin Mojito', 'Beverages', 160, 'Veg', 5],
  ['Mineral Water (1L)', 'Beverages', 40, 'Veg', 18],
  ['Aerated Soft Drink', 'Beverages', 75, 'Veg', 18],
  // Desserts (8)
  ['Gulab Jamun (2 Pcs)', 'Desserts', 110, 'Veg', 5],
  ['Rasmalai (2 Pcs)', 'Desserts', 140, 'Veg', 5],
  ['Gajar Ka Halwa', 'Desserts', 160, 'Veg', 5],
  ['Sizzling Brownie with Ice Cream', 'Desserts', 230, 'Veg', 5],
  ['Vanilla Ice Cream Scoop', 'Desserts', 110, 'Veg', 5],
  ['Chocolate Truffle Pastry', 'Desserts', 170, 'Veg', 5],
  ['Kulfi Falooda', 'Desserts', 180, 'Veg', 5],
  ['Fruit Custard', 'Desserts', 135, 'Veg', 5],
];

export const generateSeedData = () => {
  const today = todayISO();

  // 1. Branches (3)
  const branches = [
    {
      id: 'br-blr',
      name: 'Grand Elite Bengaluru (Flagship)',
      code: 'BLR',
      address: '42, Residency Road, Ashok Nagar, Bengaluru, Karnataka - 560025',
      phone: '+91 80 4123 8900',
      email: 'bengaluru@grandelitehotel.in',
      gstin: '29AABCG1234F1Z5',
      invoicePrefix: 'GEH-BLR',
      nextInvoiceSeq: 201,
      isDefault: true,
      taxRateOverride: null,
    },
    {
      id: 'br-goa',
      name: 'Grand Elite Goa Beach Resort',
      code: 'GOA',
      address: '18, Calangute Beach Road, North Goa, Goa - 403516',
      phone: '+91 832 245 6700',
      email: 'goa@grandelitehotel.in',
      gstin: '30AABCG1234F1Z1',
      invoicePrefix: 'GEH-GOA',
      nextInvoiceSeq: 121,
      isDefault: false,
      taxRateOverride: null,
    },
    {
      id: 'br-jpr',
      name: 'Grand Elite Jaipur Heritage',
      code: 'JPR',
      address: '7, MI Road, Panch Batti, Jaipur, Rajasthan - 302001',
      phone: '+91 141 237 8800',
      email: 'jaipur@grandelitehotel.in',
      gstin: '08AABCG1234F1Z9',
      invoicePrefix: 'GEH-JPR',
      nextInvoiceSeq: 95,
      isDefault: false,
      taxRateOverride: null,
    },
  ];

  // 2. Users & Roles (All 10 roles + default admin)
  const users = [
    { id: 'usr-1', name: 'Vikramaditya Rao', email: 'admin@demo.hotel', password: 'Admin@123', role: 'Super Admin', branchId: 'br-blr', active: true },
    { id: 'usr-2', name: 'Rajeshwar Singhania', email: 'owner@demo.hotel', password: 'Owner@123', role: 'Hotel Owner', branchId: 'br-blr', active: true },
    { id: 'usr-3', name: 'Ananya Deshmukh', email: 'manager@demo.hotel', password: 'Manager@123', role: 'Hotel Manager', branchId: 'br-blr', active: true },
    { id: 'usr-4', name: 'Priya Nair', email: 'reception@demo.hotel', password: 'Reception@123', role: 'Receptionist', branchId: 'br-blr', active: true },
    { id: 'usr-5', name: 'Karthik Iyer', email: 'billing@demo.hotel', password: 'Billing@123', role: 'Billing Operator', branchId: 'br-blr', active: true },
    { id: 'usr-6', name: 'Rohan Sharma', email: 'cashier@demo.hotel', password: 'Cashier@123', role: 'Restaurant Cashier', branchId: 'br-blr', active: true },
    { id: 'usr-7', name: 'Chef Arjun Menon', email: 'kitchen@demo.hotel', password: 'Kitchen@123', role: 'Kitchen Staff', branchId: 'br-blr', active: true },
    { id: 'usr-8', name: 'Lakshmi Devi', email: 'housekeeping@demo.hotel', password: 'House@123', role: 'Housekeeping Staff', branchId: 'br-blr', active: true },
    { id: 'usr-9', name: 'Suresh Kulkarni', email: 'accounts@demo.hotel', password: 'Accounts@123', role: 'Accountant', branchId: 'br-blr', active: true },
    { id: 'usr-10', name: 'Deepak Verma', email: 'inventory@demo.hotel', password: 'Inventory@123', role: 'Inventory Manager', branchId: 'br-blr', active: true },
  ];

  // 3. Rooms (60 rooms across 3 branches: 24 BLR, 20 GOA, 16 JPR)
  const rooms = [];
  const branchRoomCounts = [
    { branchId: 'br-blr', count: 24, floors: 4 },
    { branchId: 'br-goa', count: 20, floors: 3 },
    { branchId: 'br-jpr', count: 16, floors: 3 },
  ];
  const amenitiesPool = ['Free Wi-Fi', 'Smart TV', 'Mini Fridge', 'Tea/Coffee Maker', '24h Hot Water', 'Work Desk', 'Room Safe', 'Balcony'];
  let roomGlobalIdx = 0;

  branchRoomCounts.forEach(({ branchId, count, floors }) => {
    const perFloor = Math.ceil(count / floors);
    for (let i = 0; i < count; i++) {
      const floor = Math.floor(i / perFloor) + 1;
      const roomInFloor = (i % perFloor) + 1;
      const roomNumber = `${floor}0${roomInFloor}`;
      const cat = ROOM_CATEGORIES[roomGlobalIdx % ROOM_CATEGORIES.length];
      let status = 'Available';
      // Deterministic distribution: ~30 occupied, ~8 reserved, ~5 cleaning req, ~3 cleaning in prog, ~2 maintenance, ~2 inspection
      if (roomGlobalIdx < 30) status = 'Occupied';
      else if (roomGlobalIdx < 38) status = 'Reserved';
      else if (roomGlobalIdx < 43) status = 'Cleaning Required';
      else if (roomGlobalIdx < 46) status = 'Cleaning in Progress';
      else if (roomGlobalIdx < 48) status = 'Maintenance';
      else if (roomGlobalIdx < 50) status = 'Inspection Required';

      rooms.push({
        id: `rm-${branchId}-${roomNumber}`,
        branchId,
        roomNumber,
        floor,
        category: cat.name,
        categoryId: cat.id,
        name: `${cat.name} ${roomNumber}`,
        image: '',
        maxOccupancy: cat.maxOccupancy,
        bedType: cat.bedType,
        acType: cat.name === 'Dormitory' ? 'Non-AC' : 'AC',
        baseTariff: cat.baseTariff,
        weekendTariff: cat.weekendTariff,
        extraPersonCharge: cat.extraPerson,
        gstRate: cat.gstRate,
        amenities: amenitiesPool.slice(0, 4 + (roomGlobalIdx % 5)),
        description: `Well-appointed ${cat.name.toLowerCase()} on Floor ${floor} with ${cat.bedType.toLowerCase()} and modern amenities.`,
        status,
        blockedReason: status === 'Maintenance' ? 'AC Compressor Servicing' : '',
      });
      roomGlobalIdx++;
    }
  });

  // 4. Guests (150)
  const guests = [];
  const idTypes = ['Aadhaar Card', 'Passport', 'Driving License', 'Voter ID', 'PAN Card'];
  const segments = ['Leisure', 'Corporate', 'VIP', 'Repeat Guest', 'Group'];
  for (let i = 1; i <= 150; i++) {
    const fn = FIRST_NAMES[(i * 3) % FIRST_NAMES.length];
    const ln = LAST_NAMES[(i * 7) % LAST_NAMES.length];
    const city = CITIES[i % CITIES.length];
    const isCorp = i % 4 === 0;
    const comp = isCorp ? COMPANIES[i % COMPANIES.length] : null;
    const visits = (i % 8) + 1;
    const spending = visits * (4500 + (i % 10) * 1200);
    guests.push({
      id: `GST-${String(1000 + i)}`,
      fullName: `${fn} ${ln}`,
      mobile: `+91 98${String(10000000 + i * 7919).slice(0, 8)}`,
      email: `${fn.toLowerCase()}.${ln.toLowerCase()}${i}@example.in`,
      address: `${12 + (i % 80)}, MG Road, ${city}`,
      city,
      nationality: i % 15 === 0 ? 'United Kingdom' : 'Indian',
      dob: `19${75 + (i % 25)}-${String((i % 12) + 1).padStart(2, '0')}-${String((i % 28) + 1).padStart(2, '0')}`,
      idProofType: idTypes[i % idTypes.length],
      idProofNumber: `XXXX-XXXX-${String(1000 + ((i * 137) % 8999))}`,
      companyName: comp ? comp.name : '',
      companyGstin: comp ? comp.gstin : '',
      preferences: i % 3 === 0 ? 'High floor, non-smoking, extra pillows' : 'Early breakfast, quiet room',
      previousVisits: visits,
      totalSpending: spending,
      outstandingBalance: i % 12 === 0 ? 4500 : 0,
      loyaltyPoints: visits * 250,
      segment: isCorp ? 'Corporate' : segments[i % segments.length],
      notes: i % 5 === 0 ? 'VIP repeat guest — offer complimentary welcome drink.' : '',
      branchId: branches[i % 3].id,
    });
  }

  // 5. Reservations (100) & Active Check-Ins (30) & Folios
  const reservations = [];
  const checkIns = [];
  const sources = ['Website', 'Walk-In', 'Phone', 'Corporate', 'Travel Agency', 'MakeMyTrip (OTA)', 'Booking.com (OTA)', 'Group'];
  const mealPlans = ['EP (Room Only)', 'CP (Breakfast)', 'MAP (Breakfast + Dinner)', 'AP (All Meals)'];

  const occupiedRooms = rooms.filter((r) => r.status === 'Occupied');
  const reservedRooms = rooms.filter((r) => r.status === 'Reserved');

  for (let i = 1; i <= 100; i++) {
    const guest = guests[(i - 1) % guests.length];
    let room;
    let status;
    let checkInDate;
    let checkOutDate;

    if (i <= 30) {
      // 30 active check-ins matching our 30 occupied rooms
      room = occupiedRooms[i - 1];
      status = 'Checked-In';
      checkInDate = addDaysISO(today, -(i % 3));
      checkOutDate = addDaysISO(today, (i % 3) + 1);
    } else if (i <= 38) {
      // 8 upcoming reserved matching reserved rooms
      room = reservedRooms[i - 31];
      status = 'Confirmed';
      checkInDate = today;
      checkOutDate = addDaysISO(today, 2);
    } else if (i <= 55) {
      // Future reservations
      room = rooms[(i * 3) % rooms.length];
      status = i % 5 === 0 ? 'Pending' : 'Confirmed';
      checkInDate = addDaysISO(today, (i % 10) + 1);
      checkOutDate = addDaysISO(checkInDate, (i % 4) + 1);
    } else if (i <= 90) {
      // Past checked-out reservations
      room = rooms[(i * 5) % rooms.length];
      status = 'Checked-Out';
      checkInDate = addDaysISO(today, -(10 + (i % 45)));
      checkOutDate = addDaysISO(checkInDate, (i % 3) + 1);
    } else {
      // Cancelled / No-Show
      room = rooms[(i * 7) % rooms.length];
      status = i % 2 === 0 ? 'Cancelled' : 'No-Show';
      checkInDate = addDaysISO(today, -(i % 15));
      checkOutDate = addDaysISO(checkInDate, 2);
    }

    const nights = diffNights(checkInDate, checkOutDate);
    const tariff = room.baseTariff;
    const roomCharges = nights * tariff;
    const discount = i % 6 === 0 ? 500 : 0;
    const gstRate = room.gstRate || 12;
    const taxable = Math.max(0, roomCharges - discount);
    const tax = roundCurrency((taxable * gstRate) / 100);
    const totalAmount = roundCurrency(taxable + tax);
    const advancePaid = status === 'Cancelled' ? 0 : roundCurrency(totalAmount * (i <= 30 ? 0.4 : 0.3));

    const resId = `RES-${String(2026000 + i)}`;
    reservations.push({
      id: resId,
      branchId: room.branchId,
      guestId: guest.id,
      guestName: guest.fullName,
      guestMobile: guest.mobile,
      guestEmail: guest.email,
      guestAddress: guest.address,
      checkInDate,
      checkInTime: '14:00',
      checkOutDate,
      checkOutTime: '11:00',
      adults: 1 + (i % 2),
      children: i % 4 === 0 ? 1 : 0,
      roomCategory: room.category,
      roomIds: [room.id],
      roomNumbers: [room.roomNumber],
      numberOfRooms: 1,
      bookingSource: sources[i % sources.length],
      roomTariff: tariff,
      mealPlan: mealPlans[i % mealPlans.length],
      discount,
      advancePayment: advancePaid,
      paymentMethod: i % 2 === 0 ? 'UPI' : 'Credit Card',
      specialRequests: i % 3 === 0 ? 'Airport pickup requested' : '',
      notes: '',
      nights,
      roomCharges,
      taxAmount: tax,
      totalAmount,
      balanceRemaining: Math.max(0, roundCurrency(totalAmount - advancePaid)),
      status,
      createdAt: addDaysISO(checkInDate, -3),
    });

    if (status === 'Checked-In') {
      const extraCharges = i % 3 === 0 ? [{ id: `chg-${i}-1`, date: today, category: 'Room Service', description: 'Welcome Snacks & Masala Chai', amount: 480, gstRate: 5 }] : [];
      checkIns.push({
        id: `CHK-${String(100 + i)}`,
        reservationId: resId,
        branchId: room.branchId,
        guestId: guest.id,
        guestName: guest.fullName,
        guestMobile: guest.mobile,
        roomId: room.id,
        roomNumber: room.roomNumber,
        roomCategory: room.category,
        roomTariff: tariff,
        gstRate,
        checkInDate,
        checkInTime: '14:15',
        expectedCheckOutDate: checkOutDate,
        adults: 1 + (i % 2),
        children: i % 4 === 0 ? 1 : 0,
        accompanyingGuests: i % 2 === 0 ? 'Spouse' : '',
        idVerified: true,
        idProofType: guest.idProofType,
        idProofMasked: guest.idProofNumber,
        advancePaid,
        folioCharges: extraCharges,
        status: 'Active',
      });
    }
  }

  // 6. Invoices (200) & Payments (250)
  const invoices = [];
  const payments = [];
  const paymentMethods = ['UPI', 'Credit Card', 'Cash', 'Debit Card', 'Bank Transfer', 'Corporate Credit'];
  const invoiceTypes = ['Room Bill', 'Restaurant Bill', 'Room Service', 'Laundry', 'Banquet'];

  for (let i = 1; i <= 200; i++) {
    const branch = branches[i % branches.length];
    const guest = guests[(i * 2) % guests.length];
    const type = invoiceTypes[i % invoiceTypes.length];
    const daysAgo = i <= 15 ? 0 : i <= 35 ? 1 : (i % 55);
    const invDate = addDaysISO(today, -daysAgo);

    const items =
      type === 'Room Bill'
        ? [
            {
              description: `Room Stay Charges (${1 + (i % 3)} Nights)`,
              hsn: '996311',
              quantity: 1 + (i % 3),
              unitPrice: 3800 + (i % 5) * 800,
              gstRate: 12,
              discount: 0,
            },
          ]
        : type === 'Restaurant Bill'
        ? [
            {
              description: 'Dine-In Food & Beverages',
              hsn: '996331',
              quantity: 1,
              unitPrice: 850 + (i % 8) * 250,
              gstRate: 5,
              discount: 0,
            },
          ]
        : [
            {
              description: `${type} Charges`,
              hsn: '996334',
              quantity: 1,
              unitPrice: 1200 + (i % 6) * 500,
              gstRate: 18,
              discount: 0,
            },
          ];

    const isPaid = i % 9 !== 0;
    const totals = calculateInvoiceTotals({
      items,
      isInterstate: i % 15 === 0,
      advancePaid: 0,
      amountReceived: 0,
    });

    const paidAmount = isPaid ? totals.grandTotal : roundCurrency(totals.grandTotal * 0.4);
    const balanceDue = roundCurrency(totals.grandTotal - paidAmount);
    const invNumber = `${branch.invoicePrefix}/26-27/${String(1000 + i)}`;
    const invId = `INV-${String(5000 + i)}`;

    invoices.push({
      id: invId,
      invoiceNumber: invNumber,
      branchId: branch.id,
      invoiceDate: invDate,
      invoiceType: 'Tax Invoice',
      billCategory: type,
      guestId: guest.id,
      guestName: guest.fullName,
      guestPhone: guest.mobile,
      customerGstin: guest.companyGstin || '',
      roomNumber: type === 'Room Bill' ? `${1 + (i % 3)}0${1 + (i % 6)}` : '',
      checkInDate: type === 'Room Bill' ? addDaysISO(invDate, -(1 + (i % 3))) : '',
      checkOutDate: type === 'Room Bill' ? invDate : '',
      isInterstate: i % 15 === 0,
      isTaxInclusive: false,
      ...totals,
      amountReceived: paidAmount,
      totalPaid: paidAmount,
      balanceDue,
      paymentMethod: paymentMethods[i % paymentMethods.length],
      status: balanceDue === 0 ? 'Paid' : 'Partial',
      notes: '',
    });

    // Link primary payment (200)
    payments.push({
      id: `PAY-${String(7000 + i)}`,
      receiptNumber: `RCPT-${String(7000 + i)}`,
      branchId: branch.id,
      invoiceId: invId,
      invoiceNumber: invNumber,
      guestId: guest.id,
      guestName: guest.fullName,
      amount: paidAmount,
      paymentMethod: paymentMethods[i % paymentMethods.length],
      paymentType: isPaid ? 'Full Payment' : 'Partial Payment',
      referenceNumber: `TXN${Date.now().toString().slice(-5)}${i}`,
      paymentDate: invDate,
      status: 'Completed',
      notes: 'Recorded against invoice',
    });
  }

  // Add 50 advance / split payments to reach 250 payment records
  for (let i = 201; i <= 250; i++) {
    const res = reservations[(i - 201) % reservations.length];
    payments.push({
      id: `PAY-${String(7000 + i)}`,
      receiptNumber: `RCPT-${String(7000 + i)}`,
      branchId: res.branchId,
      invoiceId: '',
      invoiceNumber: res.id,
      guestId: res.guestId,
      guestName: res.guestName,
      amount: res.advancePayment || 1500,
      paymentMethod: paymentMethods[i % paymentMethods.length],
      paymentType: 'Advance Payment',
      referenceNumber: `ADV${90000 + i}`,
      paymentDate: res.createdAt,
      status: 'Completed',
      notes: `Advance for reservation ${res.id}`,
    });
  }

  // 7. Restaurant Menu Items (80)
  const menuItems = MENU_ITEMS_SEED.map((m, idx) => ({
    id: `MENU-${String(100 + idx + 1)}`,
    name: m[0],
    category: m[1],
    price: m[2],
    dietType: m[3],
    gstRate: m[4],
    available: true,
    prepTimeMins: 10 + (idx % 15),
    hsn: '996331',
  }));

  // 8. Restaurant Tables (20)
  const waiters = ['Suresh', 'Mahesh', 'Ramesh', 'Ganesh', 'Kavita'];
  const tableStatuses = ['Available', 'Occupied', 'Order Placed', 'Food Preparing', 'Bill Requested', 'Reserved', 'Cleaning'];
  const restaurantTables = [];
  for (let i = 1; i <= 20; i++) {
    const st = i <= 6 ? tableStatuses[i % tableStatuses.length] : 'Available';
    restaurantTables.push({
      id: `TBL-${String(i).padStart(2, '0')}`,
      branchId: i <= 12 ? 'br-blr' : i <= 16 ? 'br-goa' : 'br-jpr',
      tableNumber: `T-${String(i).padStart(2, '0')}`,
      capacity: i % 4 === 0 ? 6 : i % 2 === 0 ? 4 : 2,
      status: st,
      guestCount: st === 'Available' ? 0 : 2 + (i % 3),
      assignedWaiter: waiters[i % waiters.length],
      currentOrderId: st !== 'Available' && st !== 'Reserved' && st !== 'Cleaning' ? `KOT-${100 + i}` : null,
      orderValue: st !== 'Available' && st !== 'Reserved' && st !== 'Cleaning' ? 680 + i * 110 : 0,
      startedAt: st !== 'Available' ? new Date(Date.now() - i * 600000).toISOString() : null,
    });
  }

  // 9. Kitchen Orders (KDS)
  const kitchenOrders = restaurantTables
    .filter((t) => t.currentOrderId)
    .map((t, idx) => ({
      id: t.currentOrderId,
      kotNumber: t.currentOrderId,
      branchId: t.branchId,
      tableNumber: t.tableNumber,
      roomNumber: '',
      orderType: 'Dine-In',
      items: [
        { menuId: menuItems[idx * 2].id, name: menuItems[idx * 2].name, quantity: 2, price: menuItems[idx * 2].price, instructions: idx % 2 === 0 ? 'Less spicy' : '' },
        { menuId: menuItems[idx * 2 + 1].id, name: menuItems[idx * 2 + 1].name, quantity: 1, price: menuItems[idx * 2 + 1].price, instructions: '' },
      ],
      status: idx % 3 === 0 ? 'New Order' : idx % 3 === 1 ? 'Preparing' : 'Ready',
      priority: idx === 0 ? 'High' : 'Normal',
      createdAt: t.startedAt || new Date().toISOString(),
    }));

  // 10. Inventory Products (100)
  const invCategories = [
    'Food Ingredients',
    'Beverages',
    'Housekeeping Supplies',
    'Toiletries',
    'Linen',
    'Cleaning Materials',
    'Kitchen Equipment',
    'Stationery',
    'Maintenance Supplies',
  ];
  const invNames = [
    'Basmati Rice (25kg)', 'Refined Sunflower Oil (15L)', 'Paneer Fresh (1kg)', 'Amul Butter (500g)', 'Masala Tea Powder (1kg)',
    'Arabica Coffee Beans (1kg)', 'Mineral Water Case (12x1L)', 'Ginger Ale Cans (24pk)', 'Bath Towel (White Cotton)', 'Bed Sheet King Size',
    'Dental Kit (Pack of 50)', 'Herbal Shampoo 30ml (100pk)', 'Floor Disinfectant (5L)', 'Glass Cleaner Spray (5L)', 'LED Bulb 12W',
    'A4 Printing Paper (Ream)', 'Thermal Roll 80mm (Pack 10)', 'Chicken Breast (1kg)', 'Mutton Curry Cut (1kg)', 'Fresh Cream (1L)',
  ];
  const inventory = [];
  for (let i = 1; i <= 100; i++) {
    const cat = invCategories[i % invCategories.length];
    const baseName = invNames[i % invNames.length];
    const minStock = 10 + (i % 15);
    const currentStock = i % 11 === 0 ? Math.max(2, minStock - 5) : minStock + (i % 35);
    const purchasePrice = 120 + (i % 20) * 45;
    inventory.push({
      id: `PRD-${String(1000 + i)}`,
      branchId: branches[i % 3].id,
      name: `${baseName} #${Math.ceil(i / 20)}`,
      sku: `SKU-${String(1000 + i)}`,
      category: cat,
      unit: i % 3 === 0 ? 'Litre' : i % 2 === 0 ? 'Kg' : 'Pcs',
      purchasePrice,
      sellingPrice: roundCurrency(purchasePrice * 1.35),
      currentStock,
      minStock,
      supplierId: `SUP-${String(1 + (i % 15)).padStart(3, '0')}`,
      expiryDate: cat === 'Food Ingredients' || cat === 'Beverages' ? addDaysISO(today, i % 9 === 0 ? 5 : 45 + (i % 60)) : '',
      storageLocation: cat === 'Food Ingredients' ? 'Cold Store A' : 'Central Store B',
    });
  }

  // 11. Suppliers (15)
  const suppliers = [];
  for (let i = 1; i <= 15; i++) {
    suppliers.push({
      id: `SUP-${String(i).padStart(3, '0')}`,
      name: `${['Metro Cash & Carry', 'FreshFarm Agro', 'Sparkle Hospitality Supplies', 'Royal Linen Mills', 'Apex Kitchen Equipments'][i % 5]} ${i}`,
      contactPerson: `${FIRST_NAMES[i % FIRST_NAMES.length]} ${LAST_NAMES[i % LAST_NAMES.length]}`,
      mobile: `+91 97${String(20000000 + i * 1234).slice(0, 8)}`,
      email: `sales@supplier${i}.in`,
      address: `Industrial Estate Phase ${1 + (i % 3)}, ${CITIES[i % CITIES.length]}`,
      gstin: `29AABCS${1000 + i}F1Z2`,
      productsSupplied: invCategories[i % invCategories.length],
      paymentTerms: i % 2 === 0 ? 'Net 30 Days' : 'Net 15 Days',
      outstandingBalance: i % 3 === 0 ? 18500 + i * 1200 : 0,
    });
  }

  // 12. Employees (40)
  const departments = ['Reception', 'Administration', 'Restaurant', 'Kitchen', 'Housekeeping', 'Maintenance', 'Accounts', 'Security'];
  const designations = {
    Reception: 'Front Office Executive',
    Administration: 'Duty Manager',
    Restaurant: 'Steward / Captain',
    Kitchen: 'Sous Chef / Commis',
    Housekeeping: 'Room Attendant',
    Maintenance: 'Technician',
    Accounts: 'Accounts Executive',
    Security: 'Security Officer',
  };
  const employees = [];
  for (let i = 1; i <= 40; i++) {
    const dept = departments[i % departments.length];
    employees.push({
      id: `EMP-${String(100 + i)}`,
      branchId: branches[i % 3].id,
      name: `${FIRST_NAMES[(i * 5) % FIRST_NAMES.length]} ${LAST_NAMES[(i * 3) % LAST_NAMES.length]}`,
      department: dept,
      designation: designations[dept],
      mobile: `+91 99${String(30000000 + i * 4321).slice(0, 8)}`,
      email: `emp${i}@grandelitehotel.in`,
      joiningDate: `202${1 + (i % 4)}-0${1 + (i % 9)}-15`,
      salary: 18000 + (i % 8) * 4500,
      shift: i % 3 === 0 ? 'Morning (7AM - 3PM)' : i % 3 === 1 ? 'Afternoon (3PM - 11PM)' : 'Night (11PM - 7AM)',
      status: 'Active',
      attendanceToday: i % 14 === 0 ? 'Leave' : 'Present',
    });
  }

  // 13. Expenses (100)
  const expCategories = [
    'Employee Salaries', 'Electricity', 'Water', 'Internet', 'Rent',
    'Food Purchases', 'Housekeeping Supplies', 'Maintenance', 'Transportation', 'Marketing', 'Other Expenses',
  ];
  const expenses = [];
  for (let i = 1; i <= 100; i++) {
    const daysAgo = i <= 6 ? 0 : i % 55;
    expenses.push({
      id: `EXP-${String(3000 + i)}`,
      branchId: branches[i % 3].id,
      date: addDaysISO(today, -daysAgo),
      category: expCategories[i % expCategories.length],
      description: `${expCategories[i % expCategories.length]} — Monthly/Operational voucher #${i}`,
      amount: 1200 + (i % 15) * 850,
      paymentMode: i % 2 === 0 ? 'Bank Transfer' : 'Cash',
      supplierName: suppliers[i % suppliers.length].name,
      approvalStatus: i % 10 === 0 ? 'Pending' : 'Approved',
    });
  }

  // 14. Housekeeping Tasks
  const housekeepingTasks = rooms
    .filter((r) => ['Cleaning Required', 'Cleaning in Progress', 'Inspection Required'].includes(r.status))
    .map((r, idx) => ({
      id: `HK-${String(500 + idx + 1)}`,
      branchId: r.branchId,
      roomId: r.id,
      roomNumber: r.roomNumber,
      assignedTo: employees.filter((e) => e.department === 'Housekeeping')[idx % 5]?.name || 'Lakshmi Devi',
      priority: idx % 3 === 0 ? 'High' : 'Normal',
      scheduledTime: '11:30 AM',
      status: r.status === 'Cleaning Required' ? 'Pending' : r.status === 'Cleaning in Progress' ? 'In Progress' : 'Completed',
      notes: 'Standard checkout deep clean & linen change',
      createdAt: today,
    }));

  // 15. Maintenance Tickets
  const maintenanceTickets = [
    { id: 'MNT-101', branchId: 'br-blr', roomNumber: '402', category: 'AC', description: 'AC cooling low & compressor noise', priority: 'High', technician: 'Ramesh Nair', estimatedCost: 2500, actualCost: 0, reportedDate: today, status: 'In Progress' },
    { id: 'MNT-102', branchId: 'br-goa', roomNumber: '205', category: 'Plumbing', description: 'Bathroom shower mixer leaking', priority: 'Medium', technician: 'Suresh Verma', estimatedCost: 1200, actualCost: 0, reportedDate: addDaysISO(today, -1), status: 'Open' },
    { id: 'MNT-103', branchId: 'br-blr', roomNumber: '104', category: 'Electrical', description: 'Bedside reading lamp switch faulty', priority: 'Low', technician: 'Ramesh Nair', estimatedCost: 450, actualCost: 420, reportedDate: addDaysISO(today, -2), status: 'Resolved' },
  ];

  // 16. Laundry Orders
  const laundryOrders = [
    { id: 'LND-201', branchId: 'br-blr', type: 'Guest Laundry', roomNumber: '101', guestName: checkIns[0]?.guestName || 'Guest', itemsCount: 4, amount: 480, express: false, pickupDate: today, deliveryDate: addDaysISO(today, 1), assignedTo: 'Lakshmi Devi', status: 'Washing', billedToFolio: false },
    { id: 'LND-202', branchId: 'br-blr', type: 'Hotel Linen', roomNumber: 'Floor 2', guestName: 'Housekeeping', itemsCount: 25, amount: 0, express: false, pickupDate: today, deliveryDate: today, assignedTo: 'Lakshmi Devi', status: 'Ready', billedToFolio: false },
  ];

  // 17. Banquet Bookings
  const banquetBookings = [
    { id: 'BNQ-301', branchId: 'br-blr', venue: 'Grand Crystal Ballroom', eventType: 'Corporate Conference', customerName: 'Infosys Consulting Ltd.', mobile: '+91 9845011223', eventDate: addDaysISO(today, 2), startTime: '09:30', endTime: '17:30', guestCount: 120, packagePrice: 95000, cateringCharges: 45000, decorationCharges: 15000, totalAmount: 155000, advancePaid: 50000, status: 'Confirmed' },
    { id: 'BNQ-302', branchId: 'br-jpr', venue: 'Maharaja Heritage Lawn', eventType: 'Wedding Reception', customerName: 'Agarwal Family', mobile: '+91 9829044556', eventDate: addDaysISO(today, 5), startTime: '18:00', endTime: '23:30', guestCount: 300, packagePrice: 220000, cateringCharges: 120000, decorationCharges: 45000, totalAmount: 385000, advancePaid: 150000, status: 'Confirmed' },
  ];

  // 18. Purchase Orders
  const purchaseOrders = [
    { id: 'PO-401', branchId: 'br-blr', supplierId: 'SUP-001', supplierName: suppliers[0].name, date: addDaysISO(today, -2), items: [{ productId: inventory[0].id, productName: inventory[0].name, qty: 10, unitPrice: inventory[0].purchasePrice }], totalAmount: 10 * inventory[0].purchasePrice, status: 'Received' },
    { id: 'PO-402', branchId: 'br-blr', supplierId: 'SUP-002', supplierName: suppliers[1].name, date: today, items: [{ productId: inventory[2].id, productName: inventory[2].name, qty: 20, unitPrice: inventory[2].purchasePrice }], totalAmount: 20 * inventory[2].purchasePrice, status: 'Ordered' },
  ];

  // 19. Cash Register Shifts
  const cashShifts = [
    {
      id: 'SHIFT-101',
      branchId: 'br-blr',
      cashierName: 'Karthik Iyer',
      date: today,
      openingCash: 15000,
      cashSales: 18400,
      upiCollections: 34200,
      cardCollections: 28500,
      otherCollections: 5000,
      cashExpenses: 2200,
      cashWithdrawals: 0,
      refunds: 0,
      expectedClosingCash: 31200,
      actualClosingCash: 31200,
      status: 'Open',
    },
  ];

  // 20. Notifications
  const notifications = [
    { id: 'NTF-1', type: 'checkin', title: '8 Check-Ins Scheduled Today', message: '8 confirmed reservations are arriving today across branches.', time: '10 mins ago', read: false },
    { id: 'NTF-2', type: 'stock', title: 'Low Stock Alert', message: `${inventory.filter((p) => p.currentStock <= p.minStock).length} inventory items are below minimum stock threshold.`, time: '25 mins ago', read: false },
    { id: 'NTF-3', type: 'housekeeping', title: 'Rooms Pending Cleaning', message: `${housekeepingTasks.length} rooms require housekeeping attention.`, time: '1 hour ago', read: false },
    { id: 'NTF-4', type: 'payment', title: 'Pending Invoice Balances', message: 'Corporate & partial invoices have outstanding balances.', time: '2 hours ago', read: true },
  ];

  // 21. Hotel Settings
  const settings = {
    hotelName: 'GRAND ELITE HOTEL',
    businessName: 'Grand Elite Hospitality Pvt. Ltd.',
    gstin: '29AABCG1234F1Z5',
    pan: 'AABCG1234F',
    address: '42, Residency Road, Ashok Nagar, Bengaluru - 560025',
    phone: '+91 80 4123 8900',
    email: 'info@grandelitehotel.in',
    bankName: 'HDFC Bank Ltd.',
    accountNumber: '50200012345678',
    ifscCode: 'HDFC0000123',
    upiId: 'grandelitehotel@hdfcbank',
    currency: 'INR',
    timezone: 'Asia/Kolkata',
    defaultCheckInTime: '14:00',
    defaultCheckOutTime: '11:00',
    financialYear: '2026-2027',
    thermalFormat: '80mm',
    invoiceTerms: '1. Check-out time is 11:00 AM.\n2. All disputes subject to Bengaluru jurisdiction.\n3. Thank you for staying with Grand Elite Hotel.',
  };

  return {
    branches,
    users,
    rooms,
    guests,
    reservations,
    checkIns,
    invoices,
    payments,
    menuItems,
    restaurantTables,
    kitchenOrders,
    inventory,
    suppliers,
    employees,
    expenses,
    housekeepingTasks,
    maintenanceTickets,
    laundryOrders,
    banquetBookings,
    purchaseOrders,
    cashShifts,
    notifications,
    activityLogs: [
      { id: 'LOG-1', timestamp: new Date().toISOString(), user: 'Vikramaditya Rao', role: 'Super Admin', action: 'System Initialized', details: 'Demonstration dataset loaded for Grand Elite Hotel.' },
    ],
    settings,
  };
};
