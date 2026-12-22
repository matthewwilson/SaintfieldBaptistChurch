import { DEFAULT_IMAGE, SITE_NAME, withTrailingSlash } from './site.js';

export const pages = [
  {
    path: '/',
    title: SITE_NAME,
    description:
      'Saintfield Baptist Church – a Bible-believing church on the Crossgar Road, Saintfield. Sunday services at 11.30am and 6.30pm, with crèche and children’s church.',
    image: DEFAULT_IMAGE,
  },
  {
    path: '/about/',
    title: 'About Us',
    description:
      'Learn about Saintfield Baptist Church – a Bible-believing Baptist church meeting at 51 Crossgar Road, Saintfield.',
    image: '/img/about_us.jpg',
  },
  {
    path: '/about/history/',
    title: 'Our History',
    description: 'How it all began – the history of Saintfield Baptist Church on the Crossgar Road, Saintfield.',
    image: '/img/history.jpg',
  },
  {
    path: '/about/what-we-believe/',
    title: 'What We Believe',
    description:
      'Our basis of belief – what Saintfield Baptist Church believes about the Scriptures, the Godhead and the gospel.',
    image: '/img/what_we_believe.png',
  },
  {
    path: '/about/whats-on/',
    title: "What's On",
    description:
      'Sunday services at 11.30am and 6.30pm, Wednesday Bible study and prayer at 8pm, plus Sunday School, Tiny Tots, Searchers, youth fellowship and more.',
    image: '/img/about_us.jpg',
  },
  {
    path: '/live/',
    title: 'Watch Live',
    description:
      'Watch Saintfield Baptist Church Sunday services live at 11.30am and 6.30pm, or catch up with recent webcast replays.',
    image: DEFAULT_IMAGE,
  },
  {
    path: '/sermons/',
    title: 'Sermons',
    description: 'Listen to recent sermons and sermon series preached at Saintfield Baptist Church.',
    image: DEFAULT_IMAGE,
  },
  {
    path: '/daniel/',
    title: 'Daniel | Living Today in Light of Tomorrow',
    description:
      'Explore Daniel chapters 1 and 2 through eight interactive midweek Bible studies with Pastor Philip Boles at Saintfield Baptist Church.',
    image: '/daniel/assets/babylon.jpg',
    standalone: true,
  },
  {
    path: '/contact/',
    title: 'Contact Us',
    description:
      'Get in touch with Saintfield Baptist Church – 51 Crossgar Road, Saintfield. Find us on the map or email us.',
    image: '/img/contact.jpg',
  },
  {
    path: '/giving/',
    title: 'Giving',
    description:
      'Support the work of Saintfield Baptist Church through bank transfer and Gift Aid – details and forms.',
    image: '/img/giving.jpeg',
  },
];

export const pageFor = (path) => pages.find((page) => page.path === withTrailingSlash(path));
