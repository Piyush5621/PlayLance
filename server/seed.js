const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');
const connectDB = require('./config/db');
const User = require('./models/User');
const Project = require('./models/Project');
const Application = require('./models/Application');

dotenv.config();

const seedData = async ({ skipExit = false } = {}) => {
  try {
    if (!skipExit) {
      await connectDB();
    }

    const existingUsers = await User.countDocuments();
    if (existingUsers > 0 && skipExit) {
      return;
    }

    if (!skipExit) {
      await Application.deleteMany({});
      await Project.deleteMany({});
      await User.deleteMany({});
    }

    const hashedPassword = await bcrypt.hash('password123', 10);

    const [client1, client2, freelancer1, freelancer2, freelancer3] = await User.create([
      {
        name: 'Alex Morgan',
        email: 'client@playlance.dev',
        password: hashedPassword,
        role: 'client',
        bio: 'Product Lead launching SaaS & AI tools.',
        location: 'San Francisco, US',
        rating: 4.9,
      },
      {
        name: 'Priya Nair',
        email: 'priya@playlance.dev',
        password: hashedPassword,
        role: 'client',
        bio: 'Founder of a fintech startup.',
        location: 'Austin, US',
        rating: 4.8,
      },
      {
        name: 'Liam Chen',
        email: 'freelancer1@playlance.dev',
        password: hashedPassword,
        role: 'freelancer',
        bio: 'Senior MERN Stack & Next.js engineer with 6+ years building SaaS apps.',
        skills: ['React', 'Node.js', 'MongoDB', 'Tailwind CSS', 'TypeScript'],
        location: 'Toronto, CA',
        experience: '6 years',
        rating: 4.9,
      },
      {
        name: 'Sofia Rodriguez',
        email: 'freelancer2@playlance.dev',
        password: hashedPassword,
        role: 'freelancer',
        bio: 'UI/UX Designer & Frontend Specialist crafting high-conversion dashboards.',
        skills: ['Figma', 'React', 'Tailwind CSS', 'UI/UX Design'],
        location: 'Madrid, ES',
        experience: '5 years',
        rating: 4.8,
      },
      {
        name: 'Marcus Vance',
        email: 'freelancer3@playlance.dev',
        password: hashedPassword,
        role: 'freelancer',
        bio: 'Full-stack AI & Python/Node engineer.',
        skills: ['Python', 'Node.js', 'OpenAI', 'Docker', 'MongoDB'],
        location: 'London, UK',
        experience: '4 years',
        rating: 4.7,
      },
    ]);

    const now = Date.now();
    const hours = (h) => new Date(now + h * 60 * 60 * 1000);
    const days = (d) => new Date(now + d * 24 * 60 * 60 * 1000);

    const projects = await Project.create([
      {
        title: 'Build Real-Time SaaS Analytics Dashboard (MERN)',
        description:
          'Looking for a full-stack MERN developer to build an analytics dashboard with role-based auth, interactive charts, and CSV export. Reverse auction — lowest qualified bid wins!',
        category: 'Web Development',
        skills: ['React', 'Node.js', 'MongoDB', 'Tailwind CSS'],
        budget: 2400,
        auctionType: 'reverse-auction',
        biddingEndDate: hours(14),
        minBidIncrement: 25,
        deadline: days(21),
        client: client1._id,
        status: 'open',
      },
      {
        title: 'Mobile Fintech Wallet UI/UX Redesign',
        description:
          'Need a complete Figma design system and interactive prototype for our iOS/Android wallet app. Sealed-bid auction: submit your best flat quote privately.',
        category: 'UI/UX Design',
        skills: ['Figma', 'UI/UX Design', 'Mobile Apps'],
        budget: 1800,
        auctionType: 'sealed-bid',
        biddingEndDate: days(3),
        minBidIncrement: 20,
        deadline: days(14),
        client: client2._id,
        status: 'open',
      },
      {
        title: 'AI Customer Support Chatbot & Knowledge Base',
        description:
          'Integrate an LLM-powered support widget with document indexing, escalation to human agents, and admin analytics.',
        category: 'AI & Machine Learning',
        skills: ['Node.js', 'Python', 'React', 'MongoDB'],
        budget: 3200,
        auctionType: 'reverse-auction',
        biddingEndDate: days(5),
        minBidIncrement: 50,
        deadline: days(30),
        client: client1._id,
        status: 'open',
      },
      {
        title: 'Dockerize & Automate CI/CD Pipeline for E-Commerce API',
        description:
          'Fixed-price contract to containerize our Node/Express API, add health checks, and configure automated testing.',
        category: 'DevOps & Cloud',
        skills: ['Docker', 'Node.js', 'CI/CD'],
        budget: 950,
        auctionType: 'fixed-price',
        biddingEndDate: days(4),
        minBidIncrement: 10,
        deadline: days(10),
        client: client2._id,
        status: 'open',
      },
    ]);

    // Seed competitive bids on Reverse Auction #1
    const bid1 = await Application.create({
      project: projects[0]._id,
      freelancer: freelancer1._id,
      proposal: 'I have built 4 MERN analytics dashboards. Can deliver clean, tested code in 12 days.',
      bidAmount: 1950,
      deliveryDays: 12,
      bidHistory: [{ amount: 2150, deliveryDays: 14, proposal: 'Initial bid' }, { amount: 1950, deliveryDays: 12, proposal: 'Revised lower bid' }],
    });

    const bid2 = await Application.create({
      project: projects[0]._id,
      freelancer: freelancer2._id,
      proposal: 'Strong React + Tailwind dashboard experience with responsive charts.',
      bidAmount: 2100,
      deliveryDays: 15,
      bidHistory: [{ amount: 2100, deliveryDays: 15, proposal: 'Initial bid' }],
    });

    projects[0].applications.push(bid1._id, bid2._id);
    projects[0].bidCount = 2;
    projects[0].currentLowestBid = 1950;
    await projects[0].save();

    // Seed bid on Sealed Bid #2
    const bid3 = await Application.create({
      project: projects[1]._id,
      freelancer: freelancer2._id,
      proposal: 'Complete Figma component library + dark/light mode prototypes.',
      bidAmount: 1450,
      deliveryDays: 10,
      bidHistory: [{ amount: 1450, deliveryDays: 10, proposal: 'Sealed proposal' }],
    });

    projects[1].applications.push(bid3._id);
    projects[1].bidCount = 1;
    projects[1].currentLowestBid = 1450;
    await projects[1].save();

    // Seed bid on Reverse Auction #3
    const bid4 = await Application.create({
      project: projects[2]._id,
      freelancer: freelancer3._id,
      proposal: 'End-to-end RAG chatbot with Node.js streaming & admin portal.',
      bidAmount: 2750,
      deliveryDays: 18,
      bidHistory: [{ amount: 2750, deliveryDays: 18, proposal: 'Initial bid' }],
    });

    projects[2].applications.push(bid4._id);
    projects[2].bidCount = 1;
    projects[2].currentLowestBid = 2750;
    await projects[2].save();

    console.log('✅ Seeded PlayLance demo accounts and live auctions!');
    if (!skipExit) process.exit(0);
  } catch (err) {
    console.error('❌ Seed error:', err);
    if (!skipExit) process.exit(1);
  }
};

if (require.main === module) {
  seedData();
}

module.exports = seedData;
