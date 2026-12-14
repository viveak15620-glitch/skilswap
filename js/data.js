/* ==========================================================================
   SKILLSWAP — Seed Data & Constants
   ========================================================================== */

(function (global) {
  const SkillSwap = (global.SkillSwap = global.SkillSwap || {});

  const STARTING_CREDITS = 10;
  const ROLL_NUMBER = '2601070086';

  const CATEGORIES = [
    'Programming',
    'Design',
    'Artificial Intelligence',
    'Data Science',
    'Business',
    'Communication',
    'Music',
    'Photography'
  ];

  function futureIso(daysFromNow, hour, minute = 0) {
    const d = new Date();
    d.setDate(d.getDate() + daysFromNow);
    d.setHours(hour, minute, 0, 0);
    return d.toISOString();
  }

  function pastHoursIso(hoursAgo) {
    return new Date(Date.now() - hoursAgo * 3600 * 1000).toISOString();
  }

  function createSeedState() {
    const members = [
      {
        id: 'mem-harsh',
        name: 'Harsh',
        avatar: 'H',
        skills: 'Python, HTML & Web Development',
        bio: 'Full-stack student developer passionate about clean web architecture and Python automation.'
      },
      {
        id: 'mem-aarav',
        name: 'Aarav',
        avatar: 'A',
        skills: 'Java, DSA & Programming',
        bio: 'Competitive programmer and algorithms mentor helping peers master problem-solving.'
      },
      {
        id: 'mem-priya',
        name: 'Priya',
        avatar: 'P',
        skills: 'UI/UX, Figma & Graphic Design',
        bio: 'Product designer focused on accessible design systems, prototyping, and visual hierarchy.'
      },
      {
        id: 'mem-rohan',
        name: 'Rohan',
        avatar: 'R',
        skills: 'Photography, Video Editing & Communication',
        bio: 'Visual storyteller teaching composition, lighting, and confident public speaking.'
      }
    ];

    const pastSlotStart = pastHoursIso(2);

    const offers = [
      {
        id: 'off-101',
        title: 'Modern Python & Clean Scripting',
        mentorId: 'mem-harsh',
        category: 'Programming',
        level: 'Beginner',
        duration: 60,
        credits: 2,
        description: 'Build a solid foundation in Python functions, list comprehensions, and real-world automation scripts.',
        ratingSum: 24.5,
        ratingCount: 5,
        slots: [
          { id: 'slot-101-past', startTime: pastSlotStart, bookedBy: 'mem-aarav', bookingId: 'BK-1001' },
          { id: 'slot-101-1', startTime: futureIso(1, 16, 0), bookedBy: null, bookingId: null },
          { id: 'slot-101-2', startTime: futureIso(2, 18, 0), bookedBy: null, bookingId: null },
          { id: 'slot-101-3', startTime: futureIso(4, 11, 0), bookedBy: null, bookingId: null }
        ]
      },
      {
        id: 'off-102',
        title: 'Responsive HTML5 & CSS Grid Mastery',
        mentorId: 'mem-harsh',
        category: 'Programming',
        level: 'Intermediate',
        duration: 60,
        credits: 3,
        description: 'Architect production-grade responsive layouts with CSS Grid, Flexbox, and semantic HTML5.',
        ratingSum: 19.2,
        ratingCount: 4,
        slots: [
          { id: 'slot-102-1', startTime: futureIso(1, 18, 30), bookedBy: null, bookingId: null },
          { id: 'slot-102-2', startTime: futureIso(3, 15, 0), bookedBy: null, bookingId: null },
          { id: 'slot-102-3', startTime: futureIso(5, 17, 0), bookedBy: null, bookingId: null }
        ]
      },
      {
        id: 'off-103',
        title: 'Data Structures & Algorithms in Java',
        mentorId: 'mem-aarav',
        category: 'Programming',
        level: 'Intermediate',
        duration: 60,
        credits: 3,
        description: 'Master trees, graphs, and sliding-window patterns with live dry runs and complexity analysis.',
        ratingSum: 29.4,
        ratingCount: 6,
        slots: [
          { id: 'slot-103-1', startTime: futureIso(1, 16, 0), bookedBy: null, bookingId: null },
          { id: 'slot-103-2', startTime: futureIso(2, 19, 0), bookedBy: null, bookingId: null },
          { id: 'slot-103-3', startTime: futureIso(6, 10, 30), bookedBy: null, bookingId: null }
        ]
      },
      {
        id: 'off-104',
        title: 'UI/UX Design Systems with Figma',
        mentorId: 'mem-priya',
        category: 'Design',
        level: 'Intermediate',
        duration: 60,
        credits: 3,
        description: 'Learn component variants, auto-layout, spacing tokens, and interactive prototyping in Figma.',
        ratingSum: 24.8,
        ratingCount: 5,
        slots: [
          { id: 'slot-104-1', startTime: futureIso(1, 14, 0), bookedBy: null, bookingId: null },
          { id: 'slot-104-2', startTime: futureIso(3, 17, 30), bookedBy: null, bookingId: null },
          { id: 'slot-104-3', startTime: futureIso(5, 11, 0), bookedBy: null, bookingId: null }
        ]
      },
      {
        id: 'off-105',
        title: 'Prompt Engineering & Applied LLM Workflows',
        mentorId: 'mem-harsh',
        category: 'Artificial Intelligence',
        level: 'Intermediate',
        duration: 60,
        credits: 4,
        description: 'Design reliable structured prompts, evaluation checklists, and lightweight AI study assistants.',
        ratingSum: 14.7,
        ratingCount: 3,
        slots: [
          { id: 'slot-105-1', startTime: futureIso(2, 16, 0), bookedBy: null, bookingId: null },
          { id: 'slot-105-2', startTime: futureIso(4, 18, 0), bookedBy: null, bookingId: null }
        ]
      },
      {
        id: 'off-106',
        title: 'Exploratory Data Analysis with Pandas',
        mentorId: 'mem-aarav',
        category: 'Data Science',
        level: 'Beginner',
        duration: 60,
        credits: 2,
        description: 'Clean messy CSV datasets, handle missing values, and uncover insights with Python Pandas.',
        ratingSum: 18.4,
        ratingCount: 4,
        slots: [
          { id: 'slot-106-1', startTime: futureIso(2, 11, 0), bookedBy: null, bookingId: null },
          { id: 'slot-106-2', startTime: futureIso(4, 15, 30), bookedBy: null, bookingId: null },
          { id: 'slot-106-3', startTime: futureIso(6, 16, 0), bookedBy: null, bookingId: null }
        ]
      },
      {
        id: 'off-107',
        title: 'Portrait Lighting & Composition Basics',
        mentorId: 'mem-rohan',
        category: 'Photography',
        level: 'Beginner',
        duration: 30,
        credits: 1,
        description: 'Use natural window light, framing rules, and manual exposure for crisp portraits on any camera.',
        ratingSum: 24.0,
        ratingCount: 5,
        slots: [
          { id: 'slot-107-1', startTime: futureIso(1, 10, 0), bookedBy: null, bookingId: null },
          { id: 'slot-107-2', startTime: futureIso(3, 16, 30), bookedBy: null, bookingId: null }
        ]
      },
      {
        id: 'off-108',
        title: 'Confident Technical Presentations & Pitching',
        mentorId: 'mem-rohan',
        category: 'Communication',
        level: 'Beginner',
        duration: 30,
        credits: 2,
        description: 'Structure compelling 5-minute project demos, pace your delivery, and handle live Q&A.',
        ratingSum: 19.0,
        ratingCount: 4,
        slots: [
          { id: 'slot-108-1', startTime: futureIso(2, 14, 0), bookedBy: null, bookingId: null },
          { id: 'slot-108-2', startTime: futureIso(5, 16, 0), bookedBy: null, bookingId: null }
        ]
      },
      {
        id: 'off-109',
        title: 'Startup Product Validation & MVP Scoping',
        mentorId: 'mem-priya',
        category: 'Business',
        level: 'Intermediate',
        duration: 60,
        credits: 3,
        description: 'Turn a raw idea into a focused MVP scope using user interviews and lean value propositions.',
        ratingSum: 14.1,
        ratingCount: 3,
        slots: [
          { id: 'slot-109-1', startTime: futureIso(3, 11, 30), bookedBy: null, bookingId: null },
          { id: 'slot-109-2', startTime: futureIso(6, 14, 0), bookedBy: null, bookingId: null }
        ]
      },
      {
        id: 'off-110',
        title: 'Acoustic Guitar Fingerpicking Essentials',
        mentorId: 'mem-rohan',
        category: 'Music',
        level: 'Beginner',
        duration: 30,
        credits: 1,
        description: 'Build rhythm independence and clean chord transitions with classic fingerpicking patterns.',
        ratingSum: 18.8,
        ratingCount: 4,
        slots: [
          { id: 'slot-110-1', startTime: futureIso(1, 19, 30), bookedBy: null, bookingId: null },
          { id: 'slot-110-2', startTime: futureIso(4, 19, 30), bookedBy: null, bookingId: null }
        ]
      },
      {
        id: 'off-111',
        title: 'Dynamic Programming Interview Bootcamp',
        mentorId: 'mem-aarav',
        category: 'Programming',
        level: 'Advanced',
        duration: 60,
        credits: 5,
        description: 'Break down state transitions, memoization, and tabulation for top-tier coding interviews.',
        ratingSum: 24.5,
        ratingCount: 5,
        slots: [
          { id: 'slot-111-1', startTime: futureIso(2, 17, 0), bookedBy: null, bookingId: null },
          { id: 'slot-111-2', startTime: futureIso(5, 18, 30), bookedBy: null, bookingId: null }
        ]
      },
      {
        id: 'off-112',
        title: 'Brand Identity & Typography Pairing',
        mentorId: 'mem-priya',
        category: 'Design',
        level: 'Beginner',
        duration: 30,
        credits: 2,
        description: 'Choose cohesive color palettes and font pairings that make digital products look trustworthy.',
        ratingSum: 19.6,
        ratingCount: 4,
        slots: [
          { id: 'slot-112-1', startTime: futureIso(1, 12, 0), bookedBy: null, bookingId: null },
          { id: 'slot-112-2', startTime: futureIso(4, 14, 0), bookedBy: null, bookingId: null }
        ]
      },
      {
        id: 'off-113',
        title: 'Neural Networks from Scratch in NumPy',
        mentorId: 'mem-aarav',
        category: 'Artificial Intelligence',
        level: 'Advanced',
        duration: 60,
        credits: 4,
        description: 'Implement forward pass, backpropagation, and gradient descent without high-level frameworks.',
        ratingSum: 19.4,
        ratingCount: 4,
        slots: [
          { id: 'slot-113-1', startTime: futureIso(3, 19, 0), bookedBy: null, bookingId: null },
          { id: 'slot-113-2', startTime: futureIso(7, 11, 0), bookedBy: null, bookingId: null }
        ]
      },
      {
        id: 'off-114',
        title: 'Color Grading & Cinematic Cuts',
        mentorId: 'mem-rohan',
        category: 'Photography',
        level: 'Advanced',
        duration: 60,
        credits: 4,
        description: 'Master LUTs, skin-tone balancing, and pacing techniques for crisp short-form films.',
        ratingSum: 14.4,
        ratingCount: 3,
        slots: [
          // Intentionally fully booked so "Fully Booked" state is visible out of the box
          { id: 'slot-114-1', startTime: futureIso(2, 10, 0), bookedBy: 'mem-priya', bookingId: 'BK-1002' }
        ]
      }
    ];

    const bookings = [
      {
        id: 'BK-1001',
        offerId: 'off-101',
        slotId: 'slot-101-past',
        learnerId: 'mem-aarav',
        mentorId: 'mem-harsh',
        skillTitle: 'Modern Python & Clean Scripting',
        startTime: pastSlotStart,
        duration: 60,
        credits: 2,
        status: 'Booked',
        rating: null,
        createdAt: pastHoursIso(6)
      },
      {
        id: 'BK-1002',
        offerId: 'off-114',
        slotId: 'slot-114-1',
        learnerId: 'mem-priya',
        mentorId: 'mem-rohan',
        skillTitle: 'Color Grading & Cinematic Cuts',
        startTime: futureIso(2, 10, 0),
        duration: 60,
        credits: 4,
        status: 'Booked',
        rating: null,
        createdAt: pastHoursIso(3)
      }
    ];

    const ledger = [
      {
        id: 'TX-1001',
        memberId: 'mem-aarav',
        type: 'Booking deduction',
        amount: -2,
        bookingId: 'BK-1001',
        description: 'Booked "Modern Python & Clean Scripting" with Harsh',
        timestamp: pastHoursIso(6)
      },
      {
        id: 'TX-1002',
        memberId: 'mem-priya',
        type: 'Booking deduction',
        amount: -4,
        bookingId: 'BK-1002',
        description: 'Booked "Color Grading & Cinematic Cuts" with Rohan',
        timestamp: pastHoursIso(3)
      }
    ];

    const notifications = [
      {
        id: 'notif-1',
        memberId: 'mem-harsh',
        message: 'Aarav booked "Modern Python & Clean Scripting" (BK-1001). Ready to mark Completed in Mentor Desk.',
        timestamp: pastHoursIso(6),
        read: false
      },
      {
        id: 'notif-2',
        memberId: 'mem-rohan',
        message: 'Priya booked "Color Grading & Cinematic Cuts" (BK-1002).',
        timestamp: pastHoursIso(3),
        read: false
      }
    ];

    return {
      version: 1,
      currentMemberId: 'mem-harsh',
      nextBookingSeq: 1003,
      nextTxSeq: 1003,
      members,
      offers,
      bookings,
      ledger,
      notifications
    };
  }

  SkillSwap.Data = {
    STARTING_CREDITS,
    ROLL_NUMBER,
    CATEGORIES,
    createSeedState
  };
})(window);
