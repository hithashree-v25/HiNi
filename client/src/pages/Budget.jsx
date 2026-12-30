import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import API from '../api/axios';
import BudgetChart from '../components/BudgetChart';
import toast from 'react-hot-toast';
import { HiPlus, HiTrash } from 'react-icons/hi';

const Budget = () => {
  const { id } = useParams();
  const [items, setItems] = useState([]);
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ category: '', estimatedCost: '', actualCost: '', paidBy: 'Self', notes: '' });

  useEffect(() => {
    fetchData();
  }, [id]);

  const fetchData = async () => {
    try {
      const [budgetRes, eventRes] = await Promise.all([
        API.get(`/budget/${id}`),
        API.get(`/events/${id}`)
      ]);
      setItems(budgetRes.data);
      setEvent(eventRes.data);
    } catch { toast.error('Failed to load budget'); }
    setLoading(false);
  };

  const addItem = async (e) => {
    e.preventDefault();
    try {
      const res = await API.post('/budget', {
        ...form,
        estimatedCost: Number(form.estimatedCost) || 0,
        actualCost: Number(form.actualCost) || 0,
        event: id
      });
      setItems([...items, res.data]);
      setForm({ category: '', estimatedCost: '', actualCost: '', paidBy: 'Self', notes: '' });
      setShowForm(false);
      toast.success('Budget item added');
    } catch { toast.error('Failed to add budget item'); }
  };

  const togglePaid = async (itemId) => {
    try {
      const item = items.find(i => i._id === itemId);
      const res = await API.put(`/budget/${itemId}`, { paid: !item.paid });
      setItems(items.map(i => i._id === itemId ? res.data : i));
    } catch { toast.error('Failed to update'); }
  };

  const deleteItem = async (itemId) => {
    try {
      await API.delete(`/budget/${itemId}`);
      setItems(items.filter(i => i._id !== itemId));
      toast.success('Budget item deleted');
    } catch { toast.error('Failed to delete'); }
  };

  // Family Contribution Pool Calculations
  const contributors = {};
  items.forEach(item => {
    const contributor = item.paidBy || 'Self';
    const amount = item.actualCost || 0;
    if (!contributors[contributor]) {
      contributors[contributor] = 0;
    }
    contributors[contributor] += amount;
  });

  const totalSpent = Object.values(contributors).reduce((sum, val) => sum + val, 0);

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <div className="w-10 h-10 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="section-heading">Budget</h1>
          <p className="text-surface-400 mt-1">Track and manage your event expenses</p>
        </div>
        <button onClick={() => setShowForm(!showForm)} className="btn-primary flex items-center gap-2" id="add-budget-btn">
          <HiPlus className="w-5 h-5" /> Add Item
        </button>
      </div>

      {showForm && (
        <form onSubmit={addItem} className="glass-strong rounded-2xl p-6 space-y-4 animate-slide-down">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-surface-400 mb-1">Category</label>
              <input type="text" value={form.category} onChange={e => setForm({...form, category: e.target.value})}
                className="input-field" placeholder="Category (e.g., Catering, Decoration)" required id="budget-category" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-surface-400 mb-1">Estimated Cost (₹)</label>
              <input type="number" value={form.estimatedCost} onChange={e => setForm({...form, estimatedCost: e.target.value})}
                className="input-field" placeholder="Estimated cost (₹)" id="budget-estimated" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-surface-400 mb-1">Actual Cost (₹)</label>
              <input type="number" value={form.actualCost} onChange={e => setForm({...form, actualCost: e.target.value})}
                className="input-field" placeholder="Actual cost (₹)" id="budget-actual" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-surface-400 mb-1">Contribution Pool (Paid By)</label>
              <select value={form.paidBy} onChange={e => setForm({...form, paidBy: e.target.value})}
                className="input-field cursor-pointer" id="budget-paid-by">
                <option value="Self" className="bg-surface-900 text-white">Self</option>
                <option value="Bride's father" className="bg-surface-900 text-white">Bride's Father</option>
                <option value="Bride's mother" className="bg-surface-900 text-white">Bride's Mother</option>
                <option value="Groom's father" className="bg-surface-900 text-white">Groom's Father</option>
                <option value="Groom's mother" className="bg-surface-900 text-white">Groom's Mother</option>
                <option value="Other Pool" className="bg-surface-900 text-white">Other Pool</option>
              </select>
            </div>
            <div className="col-span-full">
              <label className="block text-xs font-semibold text-surface-400 mb-1">Notes</label>
              <input type="text" value={form.notes} onChange={e => setForm({...form, notes: e.target.value})}
                className="input-field" placeholder="Notes (optional)" id="budget-notes" />
            </div>
          </div>
          <div className="flex gap-3">
            <button type="submit" className="btn-primary" id="budget-submit">Add Item</button>
            <button type="button" onClick={() => setShowForm(false)} className="btn-secondary">Cancel</button>
          </div>
        </form>
      )}

      {/* Stacked Pool Bar */}
      <div className="glass-strong rounded-2xl p-6 col-span-full">
        <h3 className="text-lg font-bold text-white mb-2">Family Budget Pool Contributions</h3>
        <p className="text-xs text-surface-400 mb-6">Track payment shares across family members</p>

        {totalSpent > 0 ? (
          <div className="space-y-6">
            <div className="h-6 bg-surface-900 rounded-xl flex overflow-hidden border border-white/5">
              {Object.entries(contributors).map(([contributor, val], idx) => {
                const pct = Math.round((val / totalSpent) * 100);
                if (pct === 0) return null;
                const colors = [
                  'bg-primary-500', 'bg-accent-500', 'bg-emerald-500', 'bg-amber-500',
                  'bg-rose-500', 'bg-violet-500'
                ];
                return (
                  <div
                    key={contributor}
                    className={`h-full ${colors[idx % colors.length]} transition-all hover:brightness-110 flex items-center justify-center text-[10px] font-bold text-white`}
                    style={{ width: `${pct}%` }}
                    title={`${contributor}: ₹${val.toLocaleString('en-IN')} (${pct}%)`}
                  >
                    {pct > 8 && `${pct}%`}
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
              {Object.entries(contributors).map(([contributor, val], idx) => {
                const pct = Math.round((val / totalSpent) * 100);
                const colors = [
                  'bg-primary-500', 'bg-accent-500', 'bg-emerald-500', 'bg-amber-500',
                  'bg-rose-500', 'bg-violet-500'
                ];
                return (
                  <div key={contributor} className="glass rounded-xl p-3 border border-white/5 text-center">
                    <div className="flex items-center gap-1.5 justify-center mb-1">
                      <div className={`w-2.5 h-2.5 rounded-full ${colors[idx % colors.length]}`} />
                      <span className="text-[10px] font-bold text-surface-400 truncate">{contributor}</span>
                    </div>
                    <p className="text-sm font-extrabold text-white">₹{val.toLocaleString('en-IN')}</p>
                    <p className="text-[9px] font-semibold text-surface-500">{pct}% share</p>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="text-center py-4 text-xs text-surface-400">
            No expenses registered to populate contribution pools.
          </div>
        )}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Chart */}
        <div className="glass-strong rounded-2xl p-6">
          <h3 className="text-lg font-bold text-white mb-4">Overview</h3>
          <BudgetChart items={items} totalBudget={event?.budget || 0} />
        </div>

        {/* Item List */}
        <div className="glass-strong rounded-2xl p-6">
          <h3 className="text-lg font-bold text-white mb-4">Expense Items</h3>
          {items.length > 0 ? (
            <div className="space-y-3 max-h-[500px] overflow-y-auto pr-2">
              {items.map(item => (
                <div key={item._id} className="glass rounded-xl p-4 flex items-center justify-between group">
                  <div className="flex items-center gap-3 flex-1">
                    <button onClick={() => togglePaid(item._id)}
                      className={`w-5 h-5 rounded-md border-2 flex items-center justify-center text-xs transition-all ${
                        item.paid ? 'bg-emerald-500 border-emerald-500 text-white' : 'border-surface-600 hover:border-primary-500'
                      }`}>
                      {item.paid && '✓'}
                    </button>
                    <div>
                      <p className={`font-medium text-sm ${item.paid ? 'line-through text-surface-500' : 'text-white'}`}>
                        {item.category}
                      </p>
                      <div className="flex flex-wrap gap-2.5 mt-1 text-xs text-surface-400">
                        <span>Est: ₹{item.estimatedCost.toLocaleString('en-IN')}</span>
                        <span>Act: ₹{item.actualCost.toLocaleString('en-IN')}</span>
                        <span className="badge bg-primary-500/10 text-primary-300 border border-primary-500/20 text-[9px] py-0.5 px-1.5 rounded">
                          {item.paidBy || 'Self'}
                        </span>
                      </div>
                    </div>
                  </div>
                  <button onClick={() => deleteItem(item._id)}
                    className="opacity-0 group-hover:opacity-100 text-surface-500 hover:text-red-400 transition-all">
                    <HiTrash className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <p className="text-4xl mb-3">💰</p>
              <p className="text-surface-400">No budget items yet</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Budget;
