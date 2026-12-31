const Footer = () => {
  return (
    <footer className="border-t border-white/10 py-8 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center font-bold text-white text-sm">
              N
            </div>
            <span className="text-sm font-semibold gradient-text">HiNi</span>
          </div>
          <p className="text-surface-500 text-sm">
            © {new Date().getFullYear()} HiNi Event Management. All rights reserved.
          </p>
          <div className="flex gap-6">
            <a href="#" className="text-surface-500 hover:text-primary-400 text-sm transition-colors">Privacy</a>
            <a href="#" className="text-surface-500 hover:text-primary-400 text-sm transition-colors">Terms</a>
            <a href="#" className="text-surface-500 hover:text-primary-400 text-sm transition-colors">Contact</a>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
