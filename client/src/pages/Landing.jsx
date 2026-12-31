import { Link } from 'react-router-dom';
import { HiCalendar, HiClipboardList, HiUsers, HiCurrencyDollar, HiQrcode, HiPhotograph, HiArrowRight, HiSparkles } from 'react-icons/hi';
import Footer from '../components/Footer';
import Navbar from '../components/Navbar';

const features = [
  { icon: HiCalendar, title: 'Event Creation', desc: 'Create & customize events with smart planning suggestions for Indian & modern celebrations.', color: 'from-primary-500 to-primary-700' },
  { icon: HiClipboardList, title: 'Task Management', desc: 'Organize tasks, assign responsibilities, and track progress in real-time.', color: 'from-emerald-500 to-emerald-700' },
  { icon: HiUsers, title: 'Guest Management', desc: 'Maintain guest lists, send invites, and track RSVPs effortlessly.', color: 'from-amber-500 to-amber-700' },
  { icon: HiCurrencyDollar, title: 'Budget Tracking', desc: 'Monitor expenses with visual charts. Stay on budget without stress.', color: 'from-rose-500 to-rose-700' },
  { icon: HiQrcode, title: 'QR Code Check-in', desc: 'Seamless event day check-in with auto-generated QR codes for each guest.', color: 'from-violet-500 to-violet-700' },
  { icon: HiPhotograph, title: 'Memory Storage', desc: 'Save photos, videos, and highlights. Cherish every moment forever.', color: 'from-cyan-500 to-cyan-700' },
];

const eventTypes = [
  { name: 'Wedding', emoji: '💍' },
  { name: 'Gruhapravesha', emoji: '🏠' },
  { name: 'Birthday', emoji: '🎂' },
  { name: 'Festival', emoji: '🪔' },
  { name: 'Workshop', emoji: '📚' },
  { name: 'Corporate', emoji: '💼' },
  { name: 'Engagement', emoji: '💑' },
  { name: 'Anniversary', emoji: '🎉' },
];

const Landing = () => {
  return (
    <div className="min-h-screen">
      <Navbar />

      {/* Hero Section */}
      <section className="relative min-h-screen flex items-center justify-center overflow-hidden">
        {/* Animated background */}
        <div className="absolute inset-0">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary-500/20 rounded-full blur-3xl animate-float" />
          <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-accent-500/20 rounded-full blur-3xl animate-float" style={{ animationDelay: '3s' }} />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-primary-600/10 rounded-full blur-3xl" />
        </div>

        <div className="relative z-10 text-center px-4 max-w-5xl mx-auto pt-20">
          <div className="inline-flex items-center gap-2 bg-white/5 border border-white/10 rounded-full px-4 py-2 mb-8 backdrop-blur-sm">
            <HiSparkles className="w-4 h-4 text-accent-400" />
            <span className="text-sm text-surface-300">Smart Event Management for Every Celebration</span>
          </div>

          <h1 className="text-5xl md:text-7xl lg:text-8xl font-black mb-6 leading-tight">
            Plan Events<br />
            <span className="gradient-text">Effortlessly</span> with
            <span className="gradient-text"> HiNi</span>
          </h1>

          <p className="text-lg md:text-xl text-surface-400 max-w-2xl mx-auto mb-10 text-balance">
            From traditional Indian weddings to modern corporate events — organize, manage, and celebrate with one powerful platform.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16">
            <Link to="/register" className="btn-primary text-lg !py-3.5 !px-8 flex items-center gap-2 group">
              Get Started Free
              <HiArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </Link>
            <Link to="/login" className="btn-secondary text-lg !py-3.5 !px-8">
              Sign In
            </Link>
          </div>

          {/* Event Types Badge Row */}
          <div className="flex flex-wrap justify-center gap-3 animate-slide-up" style={{ animationDelay: '0.3s' }}>
            {eventTypes.map(type => (
              <div key={type.name} className="glass rounded-full px-4 py-2 flex items-center gap-2 hover:bg-white/10 transition-colors cursor-default">
                <span className="text-lg">{type.emoji}</span>
                <span className="text-sm text-surface-300">{type.name}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-24 px-4 relative">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="section-heading mb-4">Everything You Need</h2>
            <p className="text-surface-400 text-lg max-w-xl mx-auto">
              A complete toolkit for planning, executing, and preserving your events.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature, i) => (
              <div key={i} className="card-hover group" style={{ animationDelay: `${i * 0.1}s` }}>
                <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${feature.color} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}>
                  <feature.icon className="w-6 h-6 text-white" />
                </div>
                <h3 className="text-xl font-bold text-white mb-2">{feature.title}</h3>
                <p className="text-surface-400 text-sm leading-relaxed">{feature.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <div className="glass-strong rounded-3xl p-12 md:p-16 relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-primary-500 via-accent-500 to-primary-500" />
            <h2 className="text-3xl md:text-5xl font-bold text-white mb-4">
              Ready to Plan Your Next Event?
            </h2>
            <p className="text-surface-400 text-lg mb-8 max-w-xl mx-auto">
              Join HiNi and transform your event planning into a smooth, organized, and enjoyable experience.
            </p>
            <Link to="/register" className="btn-accent text-lg !py-3.5 !px-10 inline-flex items-center gap-2 group">
              Start Planning Now
              <HiArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default Landing;
