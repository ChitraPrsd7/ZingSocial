import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';

interface Profile {
  id: number;
  name: string;
  age: number;
  bio: string;
  role: string;
  location: string;
  compatibility: number;
  interests: string[];
  goal: string;
  gradient: string;
  photo?: string;
}

@Component({
  selector: 'app-match',
  standalone: false,
  templateUrl: './match.component.html',
  styleUrls: ['./match.component.css']
})
export class MatchComponent implements OnInit {
  activeTab: 'discover' | 'connections' = 'discover';
  activeMode: 'dating' | 'friendship' | 'business' | 'cofounder' | 'study' | 'mentor' = 'dating';
  
  showMatchModal = false;
  matchedUser: Profile | null = null;
  aiConversationStarter = '';

  // Mode Display Helper labels
  modeLabels = {
    dating: 'Dating 💖',
    friendship: 'Friendship 🤝',
    business: 'Business Networking 💼',
    cofounder: 'Startup Co-Founder 🚀',
    study: 'Study Partner 📚',
    mentor: 'Mentor 🎓'
  };

  modesList: ('dating' | 'friendship' | 'business' | 'cofounder' | 'study' | 'mentor')[] = [
    'dating',
    'friendship',
    'business',
    'cofounder',
    'study',
    'mentor'
  ];

  // Connected matches list (Simulated database)
  matches: (Profile & { lastMessage?: string; matchedAt?: Date; isOnline?: boolean })[] = [
    {
      id: 99,
      name: 'Sarah',
      age: 27,
      bio: 'Product Designer. Obsessed with clean aesthetics and user experiences.',
      role: 'Designer',
      location: 'Kathmandu',
      compatibility: 92,
      interests: ['Design', 'Travel', 'Fitness', 'Photography'],
      goal: 'Explore new aesthetic cafes',
      gradient: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
      isOnline: true,
      lastMessage: 'Hey! Are you working on any new projects?',
      matchedAt: new Date('2024-01-15T10:30:00')
    }
  ];

  // Swiped history buffer for Undo previous swipe
  private swipeHistory: { profile: Profile; swipedLike: boolean }[] = [];

  // Potential Matches dictionary keyed by mode
  private potentialMatchesDatabase: { [key: string]: Profile[] } = {
    dating: [
      {
        id: 101,
        name: 'Elena Rostova',
        age: 26,
        bio: 'UI/UX Architect. Loving gallery hops and rooftop sunsets.',
        role: 'UI/UX Designer',
        location: 'Lalitpur',
        compatibility: 95,
        interests: ['Design', 'Cooking', 'Cinema', 'Travel'],
        goal: 'Looking for a gallery hopping companion.',
        gradient: 'linear-gradient(135deg, #a855f7, #ec4899)'
      },
      {
        id: 102,
        name: 'Kshitiz Shrestha',
        age: 28,
        bio: 'Guitarist & Coffee Brewer. Let\'s explore acoustic jazz cafes.',
        role: 'Musician',
        location: 'Kathmandu',
        compatibility: 89,
        interests: ['Music', 'Coffee', 'Photography', 'Comedy'],
        goal: 'Jamming and sharing filter coffee recipes.',
        gradient: 'linear-gradient(135deg, #ec4899, #f43f5e)'
      }
    ],
    friendship: [
      {
        id: 201,
        name: 'Rohan Thapa',
        age: 24,
        bio: 'Fullstack Dev. Outdoors enthusiast. Let\'s conquer the valley hikes.',
        role: 'Software Engineer',
        location: 'Kathmandu',
        compatibility: 87,
        interests: ['Hiking', 'Gaming', 'Anime', 'Travel'],
        goal: 'Conquer the Champadevi weekend trail.',
        gradient: 'linear-gradient(135deg, #10b981, #06b6d4)'
      },
      {
        id: 202,
        name: 'Sonia Gurung',
        age: 25,
        bio: 'Blogger. Big foodie and board games enthusiast.',
        role: 'Content Creator',
        location: 'Lalitpur',
        compatibility: 90,
        interests: ['Food', 'Comedy', 'Fitness', 'Board Games'],
        goal: 'Weekly game nights and momo hunting.',
        gradient: 'linear-gradient(135deg, #f59e0b, #e11d48)'
      }
    ],
    business: [
      {
        id: 301,
        name: 'Devendra Thapa',
        age: 29,
        bio: 'AI Research Lead. Tech investor. Exchanging SaaS ideas.',
        role: 'AI Researcher',
        location: 'Kathmandu',
        compatibility: 94,
        interests: ['Machine Learning', 'Startups', 'Chess', 'Education'],
        goal: 'Discussing AI deployment scaling.',
        gradient: 'linear-gradient(135deg, #3b82f6, #06b6d4)'
      },
      {
        id: 302,
        name: 'Aayush Adhikari',
        age: 32,
        bio: 'VC Partner. Scaling pre-seed consumertech applications.',
        role: 'Investor',
        location: 'Lalitpur',
        compatibility: 88,
        interests: ['Startups', 'Finance', 'Travel', 'Music'],
        goal: 'Sourcing early-stage SaaS teams.',
        gradient: 'linear-gradient(135deg, #8b5cf6, #3b82f6)'
      }
    ],
    cofounder: [
      {
        id: 401,
        name: 'Liam O\'Connor',
        age: 28,
        bio: 'CTO & systems architect. Scaling high-performance Web Assembly backends.',
        role: 'Systems Engineer',
        location: 'Bhaktapur',
        compatibility: 91,
        interests: ['Rust', 'Web3', 'SaaS', 'Fitness'],
        goal: 'Looking for a growth/business focused co-founder.',
        gradient: 'linear-gradient(135deg, #f59e0b, #e11d48)'
      },
      {
        id: 402,
        name: 'Nisha Pandey',
        age: 30,
        bio: 'Fintech Product Lead. Ex-Stripe. Seeking code co-architect.',
        role: 'Product Manager',
        location: 'Kathmandu',
        compatibility: 93,
        interests: ['Finance', 'Product Strategy', 'SaaS', 'Travel'],
        goal: 'Co-founding a localized payment solution.',
        gradient: 'linear-gradient(135deg, #06b6d4, #10b981)'
      }
    ],
    study: [
      {
        id: 501,
        name: 'Sophia Koirala',
        age: 21,
        bio: 'Final year Medical student. Prep-partner for board exams.',
        role: 'Medical Student',
        location: 'Lalitpur',
        compatibility: 89,
        interests: ['Biology', 'Books', 'Coffee', 'Music'],
        goal: 'Forming a study group for upcoming USMLE prep.',
        gradient: 'linear-gradient(135deg, #10b981, #3b82f6)'
      },
      {
        id: 502,
        name: 'Bipul Sen',
        age: 23,
        bio: 'Actuarial sciences student. Let\'s crunch probability theories together.',
        role: 'Math Student',
        location: 'Kathmandu',
        compatibility: 85,
        interests: ['Finance', 'Chess', 'Books', 'Education'],
        goal: 'Solving practice sets for Actuarial exams.',
        gradient: 'linear-gradient(135deg, #6366f1, #a855f7)'
      }
    ],
    mentor: [
      {
        id: 601,
        name: 'Priya Nair',
        age: 35,
        bio: 'Director of Healthtech Products. Scaling mobile-first services across Asia.',
        role: 'Healthtech Director',
        location: 'Lalitpur',
        compatibility: 96,
        interests: ['Mentorship', 'Healthcare', 'SaaS', 'Scaling'],
        goal: 'Willing to mentor young engineers transitioning to product.',
        gradient: 'linear-gradient(135deg, #a855f7, #6366f1)'
      },
      {
        id: 602,
        name: 'Ramesh Adhikari',
        age: 42,
        bio: 'Senior Architect. Ex-Google. Deep systems consulting.',
        role: 'Principal Architect',
        location: 'Kathmandu',
        compatibility: 95,
        interests: ['Mentorship', 'Rust', 'Cloud Infrastructure', 'Books'],
        goal: 'Guiding junior developers on career growth.',
        gradient: 'linear-gradient(135deg, #06b6d4, #8b5cf6)'
      }
    ]
  };

  // Active Discovery deck based on active mode
  potentialMatches: Profile[] = [];

  constructor(private router: Router) {}

  ngOnInit() {
    this.loadDiscoveryDeck();
  }

  setTab(tab: 'discover' | 'connections') {
    this.activeTab = tab;
  }

  setMode(mode: 'dating' | 'friendship' | 'business' | 'cofounder' | 'study' | 'mentor') {
    this.activeMode = mode;
    this.swipeHistory = []; // Reset undo buffer on mode change
    this.loadDiscoveryDeck();
  }

  private loadDiscoveryDeck() {
    // Clone database array to allow swiping without mutation of master lists
    this.potentialMatches = [...this.potentialMatchesDatabase[this.activeMode]];
  }

  // ─── Swipe Controls ─────────────────────────────────────────────────────────

  onLike(user: Profile) {
    this.potentialMatches = this.potentialMatches.filter(u => u.id !== user.id);
    this.swipeHistory.push({ profile: user, swipedLike: true });

    // Simulate match connection (all discovery profiles match on like for demo ease)
    this.matchedUser = user;
    
    // Generate AI Conversation Starters based on shared interests and goal
    this.aiConversationStarter = this.generateAIStarter(user);
    
    const newConnection = {
      ...user,
      isOnline: true,
      lastMessage: 'Connection established! Start chatting.',
      matchedAt: new Date()
    };
    
    this.matches = [newConnection, ...this.matches];
    this.showMatchModal = true;
  }

  onDislike(user: Profile) {
    this.potentialMatches = this.potentialMatches.filter(u => u.id !== user.id);
    this.swipeHistory.push({ profile: user, swipedLike: false });
  }

  undoSwipe() {
    const lastSwipe = this.swipeHistory.pop();
    if (!lastSwipe) {
      alert('No previous swiped profiles to undo!');
      return;
    }

    const swipedUser = lastSwipe.profile;
    
    // If was liked, remove from matches
    if (lastSwipe.swipedLike) {
      this.matches = this.matches.filter(m => m.id !== swipedUser.id);
    }

    // Add back to potential matches
    this.potentialMatches = [swipedUser, ...this.potentialMatches];
  }

  closeMatchModal() {
    this.showMatchModal = false;
    this.matchedUser = null;
  }

  openChat(match: any) {
    this.closeMatchModal();
    this.router.navigate(['/chat', match.id]);
  }

  // ─── AI Conversation Starter Generator ─────────────────────────────────────

  private generateAIStarter(user: Profile): string {
    const starterTemplates = {
      dating: `You both share interests in ${user.interests.slice(0, 2).join(' & ')}. Ask if they want to collaborate on: "${user.goal}"!`,
      friendship: `Both of you like ${user.interests.slice(0, 2).join(' & ')}. Strike up a chat about: "${user.goal}"!`,
      business: `You match in startup/business interests. Suggest exchanging ideas regarding: "${user.goal}"!`,
      cofounder: `You both share SaaS/tech goals. Drop a message to pitch your skills for: "${user.goal}"!`,
      study: `You are study matches! Ask if they want to team up and tackle: "${user.goal}"!`,
      mentor: `Priya Nair specializes in product scaling. Ask a question regarding: "${user.goal}"!`
    };

    return starterTemplates[this.activeMode] || `Connect and chat with ${user.name}!`;
  }
}