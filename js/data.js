// All site content that repeats lives here. Edit this file to change projects, skills, jobs or client apps.
const shots = (n, ids) => ids.map(i => `assets/shots/${n}-${i}.webp`);

export const projects = [
  { id: 'careerqora', name: 'CareerQora', logo: 'assets/apps/careerqora-logo.webp', shots: shots('careerqora', [2, 3, 1, 4, 5]),
    bg: ['#8a3f28', '#c9694a'], what: 'An AI career companion that maps your skills, matches you to jobs, reviews your resume and runs mock interviews.',
    stack: ['SwiftUI', 'Python', 'FastAPI', 'REST APIs', 'PostgreSQL'],
    lead: 'I built the native iOS app and its backend on my own, from the first idea to the App Store.',
    points: [['Skills and career paths', 'Build a skills profile, explore roles, and see the skills each one needs and where your gaps are.'], ['Job matching', 'See how your skills line up with each job, then save it or open the original listing.'], ['Resume', 'Build a clean PDF resume and get on-device AI feedback on supported devices.'], ['Mock interviews', 'Practise questions for your target role and see which key points you covered.'], ['Application tracker', 'Keep applications, stages, notes and follow-up reminders together.']],
    links: [['App Store', 'https://apps.apple.com/in/app/careerqora/id6841413471']] },
  { id: 'nexokit', name: 'NexoKit', logo: 'assets/apps/nexokit-logo.webp', shots: shots('nexokit', [2, 4, 1, 5]), bg: ['#1a1fb0', '#4a6bff'],
    what: 'More than 13 everyday tools in one app, from EMI and GST calculators to QR codes and weather.', stack: ['Flutter', 'Dart'],
    lead: 'Designed, built and released on my own, for both iOS and Android.',
    points: [['Calculators', 'EMI, GST, BMI and age, each one quick to use.'], ['QR codes', 'Scan QR codes or create your own.'], ['Conversion', 'Currencies with live exchange rates, and commonly used units.'], ['Weather and air quality', 'Current conditions, a forecast and air quality.']],
    links: [['App Store', 'https://apps.apple.com/in/app/nexokit/id6835963155'], ['Google Play', 'https://play.google.com/store/apps/details?id=com.nexokit.app']] },
  { id: 'vybe', name: 'VYBE', logo: 'assets/apps/vybe-icon.webp', shots: shots('vybe', [1, 3, 4, 2, 5]), bg: ['#045a66', '#12bfcb'],
    what: 'A location-based community and discovery app for finding events nearby. I built both the app and its backend.', stack: ['Flutter', 'Dart', 'Python', 'FastAPI', 'REST APIs', 'PostgreSQL', 'Supabase'],
    lead: "I'm the only developer on both the Flutter app and its FastAPI backend.",
    points: [['Events nearby', 'Location-based discovery of what is happening around you.'], ['Communities', 'Find nearby communities as well as events.'], ['iOS and Android', 'One Flutter and Dart codebase for both platforms.'], ['Backend and database', 'REST APIs in Python and FastAPI, with PostgreSQL and Supabase for data.'], ['Secure accounts', 'Authentication and authorization handled by its own backend.']],
    links: [['App Store', 'https://apps.apple.com/in/app/vybe-nearby/id6847195902']] },
  { id: 'sk-expense-tracker', name: 'SK Expense Tracker', logo: 'assets/apps/expense-logo.webp', shots: shots('expense', [4, 3, 5]), bg: ['#06304f', '#17709f'],
    what: 'Income, expenses, budgets and reports across multiple accounts. No sign-in, and your data stays on your device.', stack: ['Flutter', 'Dart'],
    lead: 'A privacy-focused finance app that I designed, built and released on my own.',
    points: [['Income and expenses', 'Record and organise everyday transactions by category.'], ['Multiple accounts', 'Manage transactions across several accounts in one place.'], ['Reports and charts', 'See spending patterns by period and category.'], ['Private by design', 'There is no sign-in, and all data is stored on the device.']],
    links: [['App Store', 'https://apps.apple.com/in/app/sk-expense-tracker/id6836480767']] },
  { id: 'muscleverse', name: 'MuscleVerse', logo: 'assets/apps/muscleverse-logo.webp', shots: shots('muscleverse', [1, 2, 3, 4, 5]), bg: ['#3b1016', '#c04a45'],
    what: 'A website with a 3D body you can turn, zoom and click to explore muscles, find exercises and work out daily calories.', stack: ['JavaScript', 'Three.js', 'WebGL', 'HTML', 'CSS', 'Vite'],
    lead: 'An interactive 3D fitness website that runs in the browser on phones and computers, with nothing to install.',
    points: [['3D muscle explorer', 'Turn and zoom a male or female body, then pick any of 17 muscles to see what it does.'], ['Exercise library', 'Search 890+ exercises and filter them by equipment and level.'], ['Watch the movement', 'See exercises performed by the 3D body, with written steps alongside.'], ['Calorie calculator', 'Estimate your daily calories. What you type is not saved or sent anywhere.'], ['Open-source anatomy', 'The body is adapted from human-muscle-rig by Robin Neubauer and BodyParts3D by The Database Center for Life Science, under CC BY 4.0.']],
    links: [['Visit website', 'https://sivakumar-saragadam.github.io/MuscleVerse/']] },
];

// [name, icon from skill-icons.js, colour, optional second colour for a gradient]. 'ink' follows the theme (black or white).
export const skills = {
  'iOS development': [['Swift', 'swift', '#ff8a3d', '#f0372b'], ['SwiftUI', 'swiftui', '#22b8ff', '#0a5cff'], ['UIKit', 'uikit', '#3f8cff', '#2456d6'], ['Xcode', 'xcode', '#30b6ff', '#1470f0'], ['Combine', 'combine', '#a35bff', '#5a37e0'], ['Swift Concurrency', 'concurrency', '#ffa24a', '#f0592b'], ['Core Data', 'coredata', '#8d8df5', '#5a58c9'], ['Push Notifications', 'push', '#ff6a5c', '#f0302a']],
  'Flutter development': [['Flutter', 'flutter', '#45c8fb', '#0a72c4'], ['Dart', 'dart', '#23b5d8', '#0b6bb8'], ['Riverpod', 'riverpod', '#4b9bff', '#3a4fe0']],
  'Backend development': [['Python', 'python', '#3f8fd2', '#f2bf2c'], ['FastAPI', 'fastapi', '#12b8a4', '#018577'], ['REST APIs', 'rest', '#e0567a', '#8e1b3a'], ['GraphQL', 'graphql', '#f53ba8', '#d0077f'], ['PostgreSQL', 'postgresql', '#5b9bd0', '#336791'], ['Supabase', 'supabase', '#3ecf8e', '#1f9e66']],
  'Auth & security': [['Authentication', 'authn', '#39b87f', '#0f8a6a'], ['Authorization', 'authz', '#4d8dff', '#2f4fd6'], ['JWT', 'jwt', '#f0469a', '#6a4cf0']],
  'AI & agents': [['AI Agents', 'agents', '#f0a75a', '#c8385f'], ['Agentic Workflows', 'agentic', '#a66bf5', '#d0467f'], ['Claude Code', 'claudecode', '#e58b68', '#cf6745'], ['Codex', 'codex', 'ink']],
  'CI/CD & deployment': [['CI/CD', 'cicd', '#ff8a4a', '#d0367a'], ['GitHub Actions', 'githubactions', '#4aa8ff', '#1f74e8'], ['Fastlane', 'fastlane', '#35c1f0', '#1d6fd0'], ['App Store', 'appstore', '#25b0ff', '#0d74f0'], ['Google Play', 'googleplay', '#22c68a', '#1b8fe0'], ['Firebase', 'firebase', '#ffc02e', '#f2601c']],
  'Testing & architecture': [['XCTest', 'xctest', '#3fc079', '#168a55'], ['MVVM', 'mvvm', '#a070f8', '#6a35d8'], ['Clean Architecture', 'clean', '#e0567a', '#8e1b3a']],
  'Tools': [['Git', 'git', '#ff6a4a', '#e03c1f'], ['GitHub', 'github', 'ink'], ['Jira', 'jira', '#3f8cff', '#0c56d0']],
  'Leadership': [['Mentoring', 'mentoring', '#e0567a', '#8e1b3a'], ['Code Reviews', 'reviews', '#8a78f5', '#5140c8']],
};

export const jobs = [
  { when: 'Sep 2016 – Jun 2018', title: 'Customer Support Executive', at: 'Dreamfly Aviations', points: ['Helped customers with their business and daily operational needs, and resolved their queries.'] },
  { when: 'Dec 2018 – Dec 2020', title: 'Junior Developer', at: 'Saven Tech', points: ['Developed features and fixed issues in client iOS apps using Swift, as part of the mobile team.'] },
  { when: 'Dec 2020 – Dec 2023', title: 'Senior Developer', at: 'Saven Tech', points: ['Developed and maintained production iOS apps for clients, from development to App Store release.'] },
  { when: 'Dec 2023 – Present', title: 'Tech Lead', at: 'Saven Tech, Hyderabad', points: ['Lead a 10-member team that designs, builds, tests and maintains production iOS and Android apps.', 'Own delivery from requirements and architecture through CI/CD, store releases and production support.', 'Mentor 9+ team members through architecture decisions, code reviews and production troubleshooting.', 'Act as a primary technical contact for clients, turning business needs into technical solutions.'] },
];

export const clients = [
  ['ExamWorks', 'examworks', 'Case management, medical records and dictation for 3,000+ physicians and medical consultants.', 'Swift, UIKit, AVFoundation', 'https://apps.apple.com/us/app/examworks/id1437126109'],
  ['MES Solutions', 'mes', 'Secure tracking of independent medical exam cases, with biometric sign-in and in-app documents.', 'SwiftUI, MVVM, Core Data', 'https://apps.apple.com/us/app/mes-solutions/id1633378964'],
  ['AMR Mobile', 'amr', 'Medical reviewers read records and accept or reject cases from their phone.', 'SwiftUI, Clean Architecture', 'https://apps.apple.com/us/app/amrmobile/id961860847'],
  ['IIL Home', 'iil', 'Employee services for Indian Immunologicals, including SAP purchase order and gate pass approvals.', 'SwiftUI, SAP, REST APIs', 'https://play.google.com/store/apps/details?id=com.mobile.iil&hl=en_IN'],
  ['Aspire Lifestyles', 'aspire', 'Connects premium customers with concierge staff for travel, dining and entertainment.', 'Swift, UIKit, Chat', 'https://apps.apple.com/us/app/aspire-lifestyles-concierge/id1494663065'],
];
