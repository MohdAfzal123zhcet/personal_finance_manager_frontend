import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { Plus, Edit3, Save, X, Tag, Palette } from 'lucide-react';
import { categoryAPI } from '../services/api';

// Move CategoryForm outside to completely isolate it from parent re-renders
const CategoryForm = ({ category, isNew = false, onSave, onCancel }) => {
  const [formData, setFormData] = useState(() => {
    // Initialize only once when component mounts
    // For new categories, ignore the category prop and always start fresh
    const initial = isNew ? { name: '', icon: '📄', color: '#64748b' } : (category || { name: '', icon: '📄', color: '#64748b' });
    return initial;
  });
  const inputRef = useRef(null);


  const handleSave = useCallback(() => {
    onSave(formData);
  }, [formData, onSave]);

  // Organized icon categories with detailed metadata
  const iconCategories = {
    'Finance & Banking': {
      icon: '💰',
      icons: [
        { emoji: '🏦', name: 'Bank Building', description: 'Banking services, loans, account management' },
        { emoji: '💰', name: 'Money Bag', description: 'Cash transactions, income, large payments' },
        { emoji: '💳', name: 'Credit Card', description: 'Card payments, online shopping, subscriptions' },
        { emoji: '💎', name: 'Diamond', description: 'Luxury purchases, jewelry, investments' },
        { emoji: '🤑', name: 'Money Face', description: 'Profitable transactions, bonuses, windfalls' },
        { emoji: '📊', name: 'Bar Chart', description: 'Financial analysis, investments, portfolio' },
        { emoji: '💸', name: 'Money Wings', description: 'Expenses, spending, money going out' },
        { emoji: '🧾', name: 'Receipt', description: 'Bills, invoices, payment confirmations' },
        { emoji: '💴', name: 'Yen Banknote', description: 'Currency exchange, international payments' },
        { emoji: '💷', name: 'Pound Banknote', description: 'Foreign currency, travel expenses' },
        { emoji: '💶', name: 'Euro Banknote', description: 'European transactions, forex' },
        { emoji: '🪙', name: 'Coin', description: 'Small payments, tips, spare change' }
      ]
    },
    'Food & Dining': {
      icon: '🍽️',
      icons: [
        { emoji: '🍽️', name: 'Plate & Utensils', description: 'Restaurant meals, formal dining' },
        { emoji: '🍕', name: 'Pizza', description: 'Fast food, casual dining, delivery orders' },
        { emoji: '🍔', name: 'Burger', description: 'Quick meals, fast food chains' },
        { emoji: '☕', name: 'Coffee', description: 'Coffee shops, morning beverages, cafes' },
        { emoji: '🥘', name: 'Curry Bowl', description: 'Home cooking, ethnic cuisine, spicy food' },
        { emoji: '🍜', name: 'Noodles', description: 'Asian cuisine, soup meals, ramen' },
        { emoji: '🥗', name: 'Salad', description: 'Healthy eating, vegetables, diet food' },
        { emoji: '🍰', name: 'Cake', description: 'Desserts, celebrations, bakery items' },
        { emoji: '🍷', name: 'Wine Glass', description: 'Alcoholic beverages, fine dining' },
        { emoji: '🍺', name: 'Beer Mug', description: 'Casual drinks, bars, social outings' },
        { emoji: '🥤', name: 'Soft Drink', description: 'Beverages, sodas, cold drinks' },
        { emoji: '🍎', name: 'Apple', description: 'Groceries, fresh produce, healthy snacks' }
      ]
    },
    'Shopping & Retail': {
      icon: '🛍️',
      icons: [
        { emoji: '🛍️', name: 'Shopping Bags', description: 'General shopping, retail purchases' },
        { emoji: '🛒', name: 'Shopping Cart', description: 'Grocery shopping, supermarket trips' },
        { emoji: '👕', name: 'T-Shirt', description: 'Clothing, fashion, apparel purchases' },
        { emoji: '📱', name: 'Mobile Phone', description: 'Electronics, gadgets, tech purchases' },
        { emoji: '💻', name: 'Laptop', description: 'Computers, work equipment, tech gear' },
        { emoji: '🎁', name: 'Gift', description: 'Presents, special occasions, surprises' },
        { emoji: '👜', name: 'Handbag', description: 'Accessories, fashion items, bags' },
        { emoji: '👟', name: 'Sneakers', description: 'Footwear, sports shoes, casual wear' },
        { emoji: '💄', name: 'Lipstick', description: 'Cosmetics, beauty products, makeup' },
        { emoji: '🧴', name: 'Lotion Bottle', description: 'Personal care, toiletries, skincare' },
        { emoji: '📦', name: 'Package', description: 'Online orders, deliveries, shipments' },
        { emoji: '🏪', name: 'Convenience Store', description: 'Local shops, quick purchases, essentials' }
      ]
    },
    'Transportation': {
      icon: '🚗',
      icons: [
        { emoji: '🚗', name: 'Car', description: 'Personal vehicle, car expenses, maintenance' },
        { emoji: '🚕', name: 'Taxi', description: 'Taxi rides, ride-sharing, Uber/Ola' },
        { emoji: '🚌', name: 'Bus', description: 'Public transport, bus tickets, commuting' },
        { emoji: '🚇', name: 'Metro', description: 'Subway, metro tickets, urban transport' },
        { emoji: '✈️', name: 'Airplane', description: 'Flight tickets, air travel, vacations' },
        { emoji: '🚲', name: 'Bicycle', description: 'Bike purchases, cycling, eco-transport' },
        { emoji: '🛵', name: 'Scooter', description: 'Two-wheeler, motorcycle, delivery rides' },
        { emoji: '⛽', name: 'Fuel Pump', description: 'Petrol, diesel, vehicle fuel costs' },
        { emoji: '🅿️', name: 'Parking', description: 'Parking fees, garage costs, vehicle storage' },
        { emoji: '🚢', name: 'Ship', description: 'Water transport, ferry rides, cruises' },
        { emoji: '🚁', name: 'Helicopter', description: 'Premium transport, emergency travel' },
        { emoji: '🛣️', name: 'Highway', description: 'Toll charges, highway fees, road trips' }
      ]
    },
    'Health & Medical': {
      icon: '🏥',
      icons: [
        { emoji: '🏥', name: 'Hospital', description: 'Hospital bills, medical treatments' },
        { emoji: '🩺', name: 'Stethoscope', description: 'Doctor visits, medical checkups' },
        { emoji: '💊', name: 'Pills', description: 'Medicines, pharmacy purchases, prescriptions' },
        { emoji: '🚑', name: 'Ambulance', description: 'Emergency medical services, urgent care' },
        { emoji: '🦷', name: 'Tooth', description: 'Dental care, dentist visits, oral health' },
        { emoji: '👁️', name: 'Eye', description: 'Eye care, optometrist, vision treatment' },
        { emoji: '💉', name: 'Syringe', description: 'Vaccinations, injections, medical procedures' },
        { emoji: '⚕️', name: 'Medical Symbol', description: 'General healthcare, medical expenses' },
        { emoji: '🧬', name: 'DNA', description: 'Lab tests, genetic testing, diagnostics' },
        { emoji: '💚', name: 'Green Heart', description: 'Health supplements, wellness, fitness' },
        { emoji: '🩹', name: 'Bandage', description: 'First aid, wound care, medical supplies' }
      ]
    },
    'Entertainment & Fun': {
      icon: '🎬',
      icons: [
        { emoji: '🎬', name: 'Movie Camera', description: 'Cinema tickets, movies, film entertainment' },
        { emoji: '🎵', name: 'Musical Note', description: 'Music subscriptions, concerts, audio streaming' },
        { emoji: '🎮', name: 'Game Controller', description: 'Video games, gaming subscriptions, entertainment' },
        { emoji: '🎭', name: 'Theater Masks', description: 'Theater shows, live performances, drama' },
        { emoji: '🎪', name: 'Circus Tent', description: 'Shows, fairs, circus events, fun activities' },
        { emoji: '🎨', name: 'Artist Palette', description: 'Art supplies, creative hobbies, crafts' },
        { emoji: '🎸', name: 'Guitar', description: 'Musical instruments, music lessons, bands' },
        { emoji: '📺', name: 'Television', description: 'TV subscriptions, streaming services, cable' },
        { emoji: '🎯', name: 'Target', description: 'Sports activities, games, recreational fun' },
        { emoji: '🎲', name: 'Dice', description: 'Board games, gambling, casino visits' },
        { emoji: '🎻', name: 'Violin', description: 'Classical music, orchestra, string instruments' },
        { emoji: '🎤', name: 'Microphone', description: 'Karaoke, singing, audio equipment' }
      ]
    },
    'Home & Utilities': {
      icon: '🏠',
      icons: [
        { emoji: '🏠', name: 'House', description: 'Home expenses, rent, property costs' },
        { emoji: '🏡', name: 'House with Garden', description: 'Mortgage, home ownership, real estate' },
        { emoji: '⚡', name: 'Lightning Bolt', description: 'Electricity bills, power charges, energy' },
        { emoji: '🔑', name: 'Key', description: 'Security, locks, home access, keys' },
        { emoji: '🛏️', name: 'Bed', description: 'Bedroom items, mattresses, sleep furniture' },
        { emoji: '🪑', name: 'Chair', description: 'Furniture, home decor, seating' },
        { emoji: '🧹', name: 'Broom', description: 'Cleaning supplies, housekeeping, maintenance' },
        { emoji: '🛠️', name: 'Tools', description: 'Home repairs, maintenance tools, DIY projects' },
        { emoji: '🔨', name: 'Hammer', description: 'Construction, repairs, home improvement' },
        { emoji: '💡', name: 'Light Bulb', description: 'Lighting, electrical fixtures, bright ideas' },
        { emoji: '🚿', name: 'Shower', description: 'Water bills, plumbing, bathroom expenses' },
        { emoji: '🔥', name: 'Fire', description: 'Gas bills, heating, cooking fuel' }
      ]
    },
    'Education & Work': {
      icon: '📚',
      icons: [
        { emoji: '📚', name: 'Books', description: 'Education, textbooks, learning materials' },
        { emoji: '💼', name: 'Briefcase', description: 'Business expenses, work equipment, professional' },
        { emoji: '📊', name: 'Chart', description: 'Business analytics, reports, data analysis' },
        { emoji: '🖥️', name: 'Desktop Computer', description: 'Work equipment, office setup, computers' },
        { emoji: '✏️', name: 'Pencil', description: 'Stationery, writing supplies, school items' },
        { emoji: '📞', name: 'Telephone', description: 'Communication bills, phone services, calls' },
        { emoji: '🏢', name: 'Office Building', description: 'Office rent, business premises, workplace' },
        { emoji: '📝', name: 'Memo', description: 'Documentation, paperwork, office supplies' },
        { emoji: '📋', name: 'Clipboard', description: 'Organization, planning, administrative costs' },
        { emoji: '📈', name: 'Trending Up', description: 'Growth, success, profitable investments' },
        { emoji: '💻', name: 'Laptop Computer', description: 'Portable work equipment, mobile office' },
        { emoji: '🎓', name: 'Graduation Cap', description: 'Education fees, tuition, academic expenses' }
      ]
    },
    'Personal Care & Grooming': {
      icon: '💅',
      icons: [
        { emoji: '💇‍♀️', name: 'Haircut', description: 'Hair salon, styling, grooming services' },
        { emoji: '🧴', name: 'Lotion Bottle', description: 'Skincare products, personal hygiene items' },
        { emoji: '🪒', name: 'Razor', description: 'Shaving supplies, grooming tools, personal care' },
        { emoji: '💅', name: 'Nail Polish', description: 'Nail care, manicures, beauty treatments' },
        { emoji: '👓', name: 'Glasses', description: 'Eyewear, vision correction, optical expenses' },
        { emoji: '🧖‍♀️', name: 'Spa Treatment', description: 'Wellness, relaxation, spa services' },
        { emoji: '💄', name: 'Lipstick', description: 'Makeup, cosmetics, beauty products' },
        { emoji: '✂️', name: 'Scissors', description: 'Barber, haircut, trimming services' }
      ]
    },
    'Travel & Vacation': {
      icon: '✈️',
      icons: [
        { emoji: '✈️', name: 'Airplane', description: 'Flight tickets, air travel, airlines' },
        { emoji: '🚂', name: 'Train', description: 'Railway tickets, train travel, IRCTC' },
        { emoji: '🏨', name: 'Hotel', description: 'Accommodation, hotels, resorts, stays' },
        { emoji: '🧳', name: 'Luggage', description: 'Travel bags, suitcases, packing' },
        { emoji: '🗺️', name: 'Map', description: 'Travel planning, destinations, tours' },
        { emoji: '🏖️', name: 'Beach', description: 'Beach vacation, holiday, leisure travel' },
        { emoji: '⛷️', name: 'Skiing', description: 'Adventure travel, winter sports, mountains' },
        { emoji: '🎢', name: 'Roller Coaster', description: 'Theme parks, attractions, fun activities' }
      ]
    },
    'Grocery & Essentials': {
      icon: '🛒',
      icons: [
        { emoji: '🛒', name: 'Shopping Cart', description: 'Grocery shopping, supermarket trips' },
        { emoji: '🥬', name: 'Vegetables', description: 'Fresh produce, greens, healthy food' },
        { emoji: '🍎', name: 'Apple', description: 'Fruits, fresh produce, healthy snacks' },
        { emoji: '🥛', name: 'Milk', description: 'Dairy products, milk, essentials' },
        { emoji: '🍞', name: 'Bread', description: 'Bakery items, bread, daily essentials' },
        { emoji: '🥚', name: 'Egg', description: 'Eggs, protein, breakfast items' },
        { emoji: '🧂', name: 'Salt', description: 'Spices, condiments, kitchen essentials' },
        { emoji: '🏪', name: 'Convenience Store', description: 'Quick commerce, local shops, Blinkit, Zepto' }
      ]
    },
    'Investment & Savings': {
      icon: '📈',
      icons: [
        { emoji: '📈', name: 'Chart Up', description: 'Stocks, trading, market investments' },
        { emoji: '💹', name: 'Chart', description: 'Mutual funds, SIP, growth investments' },
        { emoji: '🏦', name: 'Bank', description: 'Fixed deposits, savings, bank investments' },
        { emoji: '💎', name: 'Diamond', description: 'Precious investments, gold, valuables' },
        { emoji: '🪙', name: 'Coin', description: 'Crypto, digital currency, coins' },
        { emoji: '📊', name: 'Bar Chart', description: 'Portfolio, analysis, investment tracking' },
        { emoji: '🎯', name: 'Target', description: 'Financial goals, savings targets' },
        { emoji: '💰', name: 'Money Bag', description: 'Wealth accumulation, savings, funds' }
      ]
    },
    'Income & Salary': {
      icon: '💵',
      icons: [
        { emoji: '💵', name: 'Dollar', description: 'Salary, income, earnings' },
        { emoji: '💸', name: 'Money Wings', description: 'Bonus, incentives, extra income' },
        { emoji: '🤑', name: 'Money Face', description: 'Profitable income, big earnings' },
        { emoji: '💰', name: 'Money Bag', description: 'Salary credit, payroll, wages' },
        { emoji: '📥', name: 'Inbox', description: 'Income received, credits, deposits' },
        { emoji: '✅', name: 'Check', description: 'Payment received, confirmed income' }
      ]
    },
    'Insurance & Protection': {
      icon: '🛡️',
      icons: [
        { emoji: '🛡️', name: 'Shield', description: 'Insurance, protection, coverage' },
        { emoji: '❤️', name: 'Heart', description: 'Health insurance, medical coverage' },
        { emoji: '🚗', name: 'Car', description: 'Motor insurance, vehicle coverage' },
        { emoji: '🏠', name: 'House', description: 'Home insurance, property protection' },
        { emoji: '✈️', name: 'Airplane', description: 'Travel insurance, trip protection' },
        { emoji: '👨‍👩‍👧', name: 'Family', description: 'Life insurance, family protection' },
        { emoji: '📋', name: 'Clipboard', description: 'Policy documents, claims, premiums' }
      ]
    },
    'EMI & Loans': {
      icon: '🏦',
      icons: [
        { emoji: '🏠', name: 'House', description: 'Home loan, mortgage, housing EMI' },
        { emoji: '🚗', name: 'Car', description: 'Car loan, vehicle financing, auto EMI' },
        { emoji: '📱', name: 'Phone', description: 'Phone EMI, gadget financing' },
        { emoji: '🎓', name: 'Graduation', description: 'Education loan, study financing' },
        { emoji: '💳', name: 'Credit Card', description: 'Credit card EMI, card payments' },
        { emoji: '📅', name: 'Calendar', description: 'Monthly EMI, scheduled payments' },
        { emoji: '🏦', name: 'Bank', description: 'Bank loans, personal loans, financing' }
      ]
    },
    'Subscriptions & Memberships': {
      icon: '🔄',
      icons: [
        { emoji: '🔄', name: 'Repeat', description: 'Recurring subscriptions, auto-renewals' },
        { emoji: '📺', name: 'TV', description: 'OTT subscriptions, streaming services' },
        { emoji: '🎵', name: 'Music', description: 'Music subscriptions, Spotify, Gaana' },
        { emoji: '📰', name: 'Newspaper', description: 'News subscriptions, magazines' },
        { emoji: '💪', name: 'Muscle', description: 'Gym membership, fitness subscriptions' },
        { emoji: '☁️', name: 'Cloud', description: 'Cloud storage, software subscriptions' },
        { emoji: '🎮', name: 'Gaming', description: 'Gaming subscriptions, PlayStation, Xbox' }
      ]
    },
    'Gifts & Donations': {
      icon: '🎁',
      icons: [
        { emoji: '🎁', name: 'Gift', description: 'Presents, gifts, special occasions' },
        { emoji: '💝', name: 'Heart Gift', description: 'Love gifts, romantic presents' },
        { emoji: '🎂', name: 'Birthday Cake', description: 'Birthday gifts, celebrations' },
        { emoji: '💒', name: 'Wedding', description: 'Wedding gifts, marriage presents' },
        { emoji: '🙏', name: 'Pray', description: 'Donations, charity, religious giving' },
        { emoji: '❤️', name: 'Heart', description: 'Charitable donations, NGO contributions' },
        { emoji: '🛕', name: 'Temple', description: 'Religious donations, temple offerings' }
      ]
    },
    'Kids & Family': {
      icon: '👶',
      icons: [
        { emoji: '👶', name: 'Baby', description: 'Baby products, infant care, diapers' },
        { emoji: '🧒', name: 'Child', description: 'Kids expenses, children items' },
        { emoji: '🧸', name: 'Teddy Bear', description: 'Toys, games, kids entertainment' },
        { emoji: '🍼', name: 'Baby Bottle', description: 'Baby food, formula, feeding' },
        { emoji: '🎒', name: 'Backpack', description: 'School bags, kids accessories' },
        { emoji: '👨‍👩‍👧', name: 'Family', description: 'Family expenses, household, parenting' },
        { emoji: '🏫', name: 'School', description: 'School fees, education, tuition' }
      ]
    },
    'Pets & Animals': {
      icon: '🐾',
      icons: [
        { emoji: '🐾', name: 'Paw Prints', description: 'Pet expenses, animal care' },
        { emoji: '🐕', name: 'Dog', description: 'Dog food, dog care, pet supplies' },
        { emoji: '🐈', name: 'Cat', description: 'Cat food, cat care, pet supplies' },
        { emoji: '🦴', name: 'Bone', description: 'Pet food, treats, snacks' },
        { emoji: '🏥', name: 'Hospital', description: 'Vet visits, pet medical care' },
        { emoji: '🧴', name: 'Bottle', description: 'Pet grooming, pet hygiene' }
      ]
    },
    'Transfer & Payments': {
      icon: '↔️',
      icons: [
        { emoji: '↔️', name: 'Exchange', description: 'Money transfers, fund transfers' },
        { emoji: '📤', name: 'Outbox', description: 'Sent money, outgoing transfers' },
        { emoji: '📥', name: 'Inbox', description: 'Received money, incoming transfers' },
        { emoji: '🔄', name: 'Sync', description: 'NEFT, RTGS, IMPS transfers' },
        { emoji: '💸', name: 'Money Wings', description: 'UPI transfers, instant payments' }
      ]
    },
    'Charges & Fees': {
      icon: '📋',
      icons: [
        { emoji: '📋', name: 'Clipboard', description: 'Service charges, processing fees' },
        { emoji: '🧾', name: 'Receipt', description: 'Bank charges, transaction fees' },
        { emoji: '💳', name: 'Card', description: 'Card fees, annual charges' },
        { emoji: '📄', name: 'Document', description: 'Documentation fees, stamp duty' },
        { emoji: '⚠️', name: 'Warning', description: 'Penalty, late fees, fines' }
      ]
    },
    'Electricity Bill': {
      icon: '⚡',
      icons: [
        { emoji: '⚡', name: 'Lightning', description: 'Electricity, power, electric bills' },
        { emoji: '💡', name: 'Light Bulb', description: 'Electric bill, power consumption' },
        { emoji: '🔌', name: 'Plug', description: 'Power connection, electricity usage' },
        { emoji: '📊', name: 'Chart', description: 'Power meter, consumption tracking' }
      ]
    },
    'Recharge': {
      icon: '📱',
      icons: [
        { emoji: '📱', name: 'Phone', description: 'Mobile recharge, prepaid, postpaid' },
        { emoji: '📶', name: 'Signal', description: 'Network recharge, data pack' },
        { emoji: '🔋', name: 'Battery', description: 'Top up, talktime, recharge' },
        { emoji: '📡', name: 'Antenna', description: 'DTH recharge, Tata Sky, Dish TV' }
      ]
    },
    'Rent': {
      icon: '🏠',
      icons: [
        { emoji: '🏠', name: 'House', description: 'House rent, home rental' },
        { emoji: '🏢', name: 'Building', description: 'Apartment rent, flat rent' },
        { emoji: '🔑', name: 'Key', description: 'Rental property, tenant payment' },
        { emoji: '🏘️', name: 'Houses', description: 'PG rent, hostel, accommodation' },
        { emoji: '📝', name: 'Contract', description: 'Lease agreement, rental contract' }
      ]
    },
    'General & Other': {
      icon: '📄',
      icons: [
        { emoji: '📄', name: 'Document', description: 'Official papers, documents, administrative fees' },
        { emoji: '🎯', name: 'Direct Hit', description: 'Goals, targets, specific objectives' },
        { emoji: '📌', name: 'Pushpin', description: 'Important items, reminders, priority expenses' },
        { emoji: '🔖', name: 'Bookmark', description: 'References, saved items, bookmarked expenses' },
        { emoji: '📍', name: 'Location Pin', description: 'Location-based expenses, travel, maps' },
        { emoji: '🏷️', name: 'Label', description: 'Tagged items, categorized expenses, labels' },
        { emoji: '⭐', name: 'Star', description: 'Favorites, premium items, special purchases' },
        { emoji: '🔔', name: 'Bell', description: 'Notifications, alerts, reminders, subscriptions' },
        { emoji: '📢', name: 'Megaphone', description: 'Announcements, marketing, advertising costs' },
        { emoji: '❓', name: 'Question Mark', description: 'Unknown category, miscellaneous items' },
        { emoji: '📋', name: 'Clipboard', description: 'Lists, organization, planning expenses' },
        { emoji: '🗂️', name: 'File Folder', description: 'Filing, organization, document management' }
      ]
    }
  };

  const availableColors = ['#ef4444', '#3b82f6', '#f59e0b', '#06b6d4', '#8b5cf6', '#f97316', '#6366f1', '#64748b', '#10b981', '#0891b2', '#ec4899', '#84cc16'];

  return (
    <div className="bg-gray-50 border-2 border-dashed border-gray-300 rounded-xl p-6">
      <h3 className="text-lg font-semibold text-gray-800 mb-4">
        {isNew ? 'Create New Category' : 'Edit Category'}
      </h3>
      
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Category Name
          </label>
          <input
            ref={inputRef}
            type="text"
            value={formData.name || ''}
            onChange={(e) => {
              setFormData(prev => ({...prev, name: e.target.value}));
            }}
            placeholder="Enter category name"
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
            maxLength={50}
            autoFocus={isNew}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Icon
          </label>
          <div className="max-h-64 overflow-y-auto border border-gray-200 rounded-lg p-3 bg-gray-50">
            {Object.entries(iconCategories).map(([categoryName, categoryData]) => (
              <div key={categoryName} className="mb-4 last:mb-0">
                <div className="flex items-center mb-2">
                  <span className="text-sm mr-2">{categoryData.icon}</span>
                  <h4 className="text-xs font-medium text-gray-600 uppercase tracking-wide">
                    {categoryName}
                  </h4>
                </div>
                <div className="grid grid-cols-9 gap-2">
                  {categoryData.icons.map((iconData) => (
                    <button
                      key={iconData.emoji}
                      onClick={() => setFormData(prev => ({...prev, icon: iconData.emoji}))}
                      title={`${iconData.name} - ${iconData.description}`}
                      className={`p-2 rounded-lg border-2 transition-all hover:scale-105 hover:shadow-md ${
                        formData.icon === iconData.emoji
                          ? 'border-purple-500 bg-purple-50 shadow-sm'
                          : 'border-gray-200 hover:border-purple-300 bg-white'
                      }`}
                    >
                      <span className="text-lg">{iconData.emoji}</span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Color
          </label>
          <div className="grid grid-cols-6 gap-2">
            {availableColors.map((color) => (
              <button
                key={color}
                onClick={() => setFormData(prev => ({...prev, color}))}
                className={`w-8 h-8 rounded-full border-2 transition-all ${
                  formData.color === color
                    ? 'border-gray-800 scale-110'
                    : 'border-gray-300 hover:scale-105'
                }`}
                style={{ backgroundColor: color }}
              />
            ))}
          </div>
        </div>

        <div className="flex space-x-3 pt-4">
          <button
            onClick={onCancel}
            className="flex-1 px-4 py-2 text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={!formData.name.trim()}
            className={`flex-1 px-4 py-2 rounded-lg font-medium transition-all flex items-center justify-center space-x-2 ${
              formData.name.trim()
                ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white hover:shadow-lg'
                : 'bg-gray-300 text-gray-500 cursor-not-allowed'
            }`}
          >
            <Save className="h-4 w-4" />
            <span>{isNew ? 'Create' : 'Update'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

const CategoryManagement = ({ onClose, onCategoryChange }) => {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [editingCategory, setEditingCategory] = useState(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState('all'); // 'all', 'active', 'inactive'

  // Stable initial category object
  const initialCategory = useMemo(() => ({ name: '', icon: '📄', color: '#64748b' }), []);


  // Organized icon categories with detailed metadata
  const iconCategories = {
    'Finance & Banking': {
      icon: '💰',
      icons: [
        { emoji: '🏦', name: 'Bank Building', description: 'Banking services, loans, account management' },
        { emoji: '💰', name: 'Money Bag', description: 'Cash transactions, income, large payments' },
        { emoji: '💳', name: 'Credit Card', description: 'Card payments, online shopping, subscriptions' },
        { emoji: '💎', name: 'Diamond', description: 'Luxury purchases, jewelry, investments' },
        { emoji: '🤑', name: 'Money Face', description: 'Profitable transactions, bonuses, windfalls' },
        { emoji: '📊', name: 'Bar Chart', description: 'Financial analysis, investments, portfolio' },
        { emoji: '💸', name: 'Money Wings', description: 'Expenses, spending, money going out' },
        { emoji: '🧾', name: 'Receipt', description: 'Bills, invoices, payment confirmations' },
        { emoji: '💴', name: 'Yen Banknote', description: 'Currency exchange, international payments' },
        { emoji: '💷', name: 'Pound Banknote', description: 'Foreign currency, travel expenses' },
        { emoji: '💶', name: 'Euro Banknote', description: 'European transactions, forex' },
        { emoji: '🪙', name: 'Coin', description: 'Small payments, tips, spare change' }
      ]
    },
    'Food & Dining': {
      icon: '🍽️',
      icons: [
        { emoji: '🍽️', name: 'Plate & Utensils', description: 'Restaurant meals, formal dining' },
        { emoji: '🍕', name: 'Pizza', description: 'Fast food, casual dining, delivery orders' },
        { emoji: '🍔', name: 'Burger', description: 'Quick meals, fast food chains' },
        { emoji: '☕', name: 'Coffee', description: 'Coffee shops, morning beverages, cafes' },
        { emoji: '🥘', name: 'Curry Bowl', description: 'Home cooking, ethnic cuisine, spicy food' },
        { emoji: '🍜', name: 'Noodles', description: 'Asian cuisine, soup meals, ramen' },
        { emoji: '🥗', name: 'Salad', description: 'Healthy eating, vegetables, diet food' },
        { emoji: '🍰', name: 'Cake', description: 'Desserts, celebrations, bakery items' },
        { emoji: '🍷', name: 'Wine Glass', description: 'Alcoholic beverages, fine dining' },
        { emoji: '🍺', name: 'Beer Mug', description: 'Casual drinks, bars, social outings' },
        { emoji: '🥤', name: 'Soft Drink', description: 'Beverages, sodas, cold drinks' },
        { emoji: '🍎', name: 'Apple', description: 'Groceries, fresh produce, healthy snacks' }
      ]
    },
    'Shopping & Retail': {
      icon: '🛍️',
      icons: [
        { emoji: '🛍️', name: 'Shopping Bags', description: 'General shopping, retail purchases' },
        { emoji: '🛒', name: 'Shopping Cart', description: 'Grocery shopping, supermarket trips' },
        { emoji: '👕', name: 'T-Shirt', description: 'Clothing, fashion, apparel purchases' },
        { emoji: '📱', name: 'Mobile Phone', description: 'Electronics, gadgets, tech purchases' },
        { emoji: '💻', name: 'Laptop', description: 'Computers, work equipment, tech gear' },
        { emoji: '🎁', name: 'Gift', description: 'Presents, special occasions, surprises' },
        { emoji: '👜', name: 'Handbag', description: 'Accessories, fashion items, bags' },
        { emoji: '👟', name: 'Sneakers', description: 'Footwear, sports shoes, casual wear' },
        { emoji: '💄', name: 'Lipstick', description: 'Cosmetics, beauty products, makeup' },
        { emoji: '🧴', name: 'Lotion Bottle', description: 'Personal care, toiletries, skincare' },
        { emoji: '📦', name: 'Package', description: 'Online orders, deliveries, shipments' },
        { emoji: '🏪', name: 'Convenience Store', description: 'Local shops, quick purchases, essentials' }
      ]
    },
    'Transportation': {
      icon: '🚗',
      icons: [
        { emoji: '🚗', name: 'Car', description: 'Personal vehicle, car expenses, maintenance' },
        { emoji: '🚕', name: 'Taxi', description: 'Taxi rides, ride-sharing, Uber/Ola' },
        { emoji: '🚌', name: 'Bus', description: 'Public transport, bus tickets, commuting' },
        { emoji: '🚇', name: 'Metro', description: 'Subway, metro tickets, urban transport' },
        { emoji: '✈️', name: 'Airplane', description: 'Flight tickets, air travel, vacations' },
        { emoji: '🚲', name: 'Bicycle', description: 'Bike purchases, cycling, eco-transport' },
        { emoji: '🛵', name: 'Scooter', description: 'Two-wheeler, motorcycle, delivery rides' },
        { emoji: '⛽', name: 'Fuel Pump', description: 'Petrol, diesel, vehicle fuel costs' },
        { emoji: '🅿️', name: 'Parking', description: 'Parking fees, garage costs, vehicle storage' },
        { emoji: '🚢', name: 'Ship', description: 'Water transport, ferry rides, cruises' },
        { emoji: '🚁', name: 'Helicopter', description: 'Premium transport, emergency travel' },
        { emoji: '🛣️', name: 'Highway', description: 'Toll charges, highway fees, road trips' }
      ]
    },
    'Health & Medical': {
      icon: '🏥',
      icons: [
        { emoji: '🏥', name: 'Hospital', description: 'Hospital bills, medical treatments' },
        { emoji: '🩺', name: 'Stethoscope', description: 'Doctor visits, medical checkups' },
        { emoji: '💊', name: 'Pills', description: 'Medicines, pharmacy purchases, prescriptions' },
        { emoji: '🚑', name: 'Ambulance', description: 'Emergency medical services, urgent care' },
        { emoji: '🦷', name: 'Tooth', description: 'Dental care, dentist visits, oral health' },
        { emoji: '👁️', name: 'Eye', description: 'Eye care, optometrist, vision treatment' },
        { emoji: '💉', name: 'Syringe', description: 'Vaccinations, injections, medical procedures' },
        { emoji: '⚕️', name: 'Medical Symbol', description: 'General healthcare, medical expenses' },
        { emoji: '🧬', name: 'DNA', description: 'Lab tests, genetic testing, diagnostics' },
        { emoji: '💚', name: 'Green Heart', description: 'Health supplements, wellness, fitness' },
        { emoji: '🩹', name: 'Bandage', description: 'First aid, wound care, medical supplies' }
      ]
    },
    'Entertainment & Fun': {
      icon: '🎬',
      icons: [
        { emoji: '🎬', name: 'Movie Camera', description: 'Cinema tickets, movies, film entertainment' },
        { emoji: '🎵', name: 'Musical Note', description: 'Music subscriptions, concerts, audio streaming' },
        { emoji: '🎮', name: 'Game Controller', description: 'Video games, gaming subscriptions, entertainment' },
        { emoji: '🎭', name: 'Theater Masks', description: 'Theater shows, live performances, drama' },
        { emoji: '🎪', name: 'Circus Tent', description: 'Shows, fairs, circus events, fun activities' },
        { emoji: '🎨', name: 'Artist Palette', description: 'Art supplies, creative hobbies, crafts' },
        { emoji: '🎸', name: 'Guitar', description: 'Musical instruments, music lessons, bands' },
        { emoji: '📺', name: 'Television', description: 'TV subscriptions, streaming services, cable' },
        { emoji: '🎯', name: 'Target', description: 'Sports activities, games, recreational fun' },
        { emoji: '🎲', name: 'Dice', description: 'Board games, gambling, casino visits' },
        { emoji: '🎻', name: 'Violin', description: 'Classical music, orchestra, string instruments' },
        { emoji: '🎤', name: 'Microphone', description: 'Karaoke, singing, audio equipment' }
      ]
    },
    'Home & Utilities': {
      icon: '🏠',
      icons: [
        { emoji: '🏠', name: 'House', description: 'Home expenses, rent, property costs' },
        { emoji: '🏡', name: 'House with Garden', description: 'Mortgage, home ownership, real estate' },
        { emoji: '⚡', name: 'Lightning Bolt', description: 'Electricity bills, power charges, energy' },
        { emoji: '🔑', name: 'Key', description: 'Security, locks, home access, keys' },
        { emoji: '🛏️', name: 'Bed', description: 'Bedroom items, mattresses, sleep furniture' },
        { emoji: '🪑', name: 'Chair', description: 'Furniture, home decor, seating' },
        { emoji: '🧹', name: 'Broom', description: 'Cleaning supplies, housekeeping, maintenance' },
        { emoji: '🛠️', name: 'Tools', description: 'Home repairs, maintenance tools, DIY projects' },
        { emoji: '🔨', name: 'Hammer', description: 'Construction, repairs, home improvement' },
        { emoji: '💡', name: 'Light Bulb', description: 'Lighting, electrical fixtures, bright ideas' },
        { emoji: '🚿', name: 'Shower', description: 'Water bills, plumbing, bathroom expenses' },
        { emoji: '🔥', name: 'Fire', description: 'Gas bills, heating, cooking fuel' }
      ]
    },
    'Education & Work': {
      icon: '📚',
      icons: [
        { emoji: '📚', name: 'Books', description: 'Education, textbooks, learning materials' },
        { emoji: '💼', name: 'Briefcase', description: 'Business expenses, work equipment, professional' },
        { emoji: '📊', name: 'Chart', description: 'Business analytics, reports, data analysis' },
        { emoji: '🖥️', name: 'Desktop Computer', description: 'Work equipment, office setup, computers' },
        { emoji: '✏️', name: 'Pencil', description: 'Stationery, writing supplies, school items' },
        { emoji: '📞', name: 'Telephone', description: 'Communication bills, phone services, calls' },
        { emoji: '🏢', name: 'Office Building', description: 'Office rent, business premises, workplace' },
        { emoji: '📝', name: 'Memo', description: 'Documentation, paperwork, office supplies' },
        { emoji: '📋', name: 'Clipboard', description: 'Organization, planning, administrative costs' },
        { emoji: '📈', name: 'Trending Up', description: 'Growth, success, profitable investments' },
        { emoji: '💻', name: 'Laptop Computer', description: 'Portable work equipment, mobile office' },
        { emoji: '🎓', name: 'Graduation Cap', description: 'Education fees, tuition, academic expenses' }
      ]
    },
    'Personal Care': {
      icon: '💅',
      icons: [
        { emoji: '💇‍♀️', name: 'Haircut', description: 'Hair salon, styling, grooming services' },
        { emoji: '🧴', name: 'Lotion Bottle', description: 'Skincare products, personal hygiene items' },
        { emoji: '🪒', name: 'Razor', description: 'Shaving supplies, grooming tools, personal care' },
        { emoji: '💅', name: 'Nail Polish', description: 'Nail care, manicures, beauty treatments' },
        { emoji: '👔', name: 'Necktie', description: 'Formal wear, business attire, professional clothes' },
        { emoji: '👗', name: 'Dress', description: 'Fashion, formal clothing, special occasion wear' },
        { emoji: '🧳', name: 'Suitcase', description: 'Travel gear, luggage, vacation expenses' },
        { emoji: '👓', name: 'Glasses', description: 'Eyewear, vision correction, optical expenses' },
        { emoji: '⌚', name: 'Watch', description: 'Timepieces, accessories, jewelry' },
        { emoji: '💍', name: 'Ring', description: 'Jewelry, precious items, special purchases' },
        { emoji: '🧖‍♀️', name: 'Spa Treatment', description: 'Wellness, relaxation, spa services' },
        { emoji: '💄', name: 'Lipstick', description: 'Makeup, cosmetics, beauty products' }
      ]
    },
    'General & Other': {
      icon: '📄',
      icons: [
        { emoji: '📄', name: 'Document', description: 'Official papers, documents, administrative fees' },
        { emoji: '🎯', name: 'Direct Hit', description: 'Goals, targets, specific objectives' },
        { emoji: '📌', name: 'Pushpin', description: 'Important items, reminders, priority expenses' },
        { emoji: '🔖', name: 'Bookmark', description: 'References, saved items, bookmarked expenses' },
        { emoji: '📍', name: 'Location Pin', description: 'Location-based expenses, travel, maps' },
        { emoji: '🏷️', name: 'Label', description: 'Tagged items, categorized expenses, labels' },
        { emoji: '⭐', name: 'Star', description: 'Favorites, premium items, special purchases' },
        { emoji: '🔔', name: 'Bell', description: 'Notifications, alerts, reminders, subscriptions' },
        { emoji: '📢', name: 'Megaphone', description: 'Announcements, marketing, advertising costs' },
        { emoji: '❓', name: 'Question Mark', description: 'Unknown category, miscellaneous items' },
        { emoji: '📋', name: 'Clipboard', description: 'Lists, organization, planning expenses' },
        { emoji: '🗂️', name: 'File Folder', description: 'Filing, organization, document management' }
      ]
    }
  };

  // Flatten all icons for backwards compatibility (if needed in future)
  // const availableIcons = Object.values(iconCategories).flatMap(category => category.icons);
  const availableColors = ['#ef4444', '#3b82f6', '#f59e0b', '#06b6d4', '#8b5cf6', '#f97316', '#6366f1', '#64748b', '#10b981', '#0891b2', '#ec4899', '#84cc16'];

  const fetchCategories = useCallback(async () => {
    try {
      setLoading(true);
      const response = await categoryAPI.getAllCategoriesWithStatus();
      setCategories(response.data || []);
    } catch (err) {
      setError('Failed to fetch categories');
      console.error('Error fetching categories:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  const handleCreateCategory = useCallback(async (categoryData) => {
    if (!categoryData.name.trim()) {
      setError('Category name is required');
      return;
    }

    try {
      setLoading(true);
      await categoryAPI.createCategory(categoryData);
      setSuccess('Category created successfully!');
      setShowCreateForm(false);
      await fetchCategories();
      if (onCategoryChange) onCategoryChange();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create category');
      console.error('Error creating category:', err);
    } finally {
      setLoading(false);
    }
  }, [fetchCategories, onCategoryChange]);

  const handleUpdateCategory = async (id, categoryData) => {
    if (!categoryData.name.trim()) {
      setError('Category name is required');
      return;
    }

    try {
      setLoading(true);
      await categoryAPI.updateCategory(id, categoryData);
      setSuccess('Category updated successfully!');
      setEditingCategory(null);
      await fetchCategories();
      if (onCategoryChange) onCategoryChange();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to update category');
      console.error('Error updating category:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleCategoryStatus = async (id, name, currentStatus) => {
    const action = currentStatus ? 'deactivate' : 'activate';
    const message = currentStatus 
      ? `Are you sure you want to deactivate the category "${name}"? It will no longer be available for new transactions.`
      : `Are you sure you want to activate the category "${name}"?`;
    
    if (!window.confirm(message)) {
      return;
    }

    try {
      setLoading(true);
      await categoryAPI.toggleCategoryStatus(id);
      setSuccess(`Category ${action}d successfully!`);
      await fetchCategories();
      if (onCategoryChange) onCategoryChange();
    } catch (err) {
      setError(err.response?.data?.error || `Failed to ${action} category`);
      console.error(`Error ${action}ing category:`, err);
    } finally {
      setLoading(false);
    }
  };

  const clearMessages = useCallback(() => {
    setError(null);
    setSuccess(null);
  }, []);

  const startEditing = (category) => {
    setEditingCategory({
      ...category,
      originalData: { ...category }
    });
    clearMessages();
  };

  const cancelEditing = () => {
    setEditingCategory(null);
    clearMessages();
  };

  const startCreating = useCallback(() => {
    setShowCreateForm(true);
    clearMessages();
  }, [clearMessages]);

  const cancelCreating = useCallback(() => {
    setShowCreateForm(false);
    clearMessages();
  }, [clearMessages]);


  const CategoryCard = ({ category }) => (
    <div className={`bg-white rounded-xl p-4 border-2 transition-all ${
      category.isActive 
        ? 'border-gray-200 hover:border-gray-300' 
        : 'border-gray-200 bg-gray-50 opacity-75'
    }`}>
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div
            className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-semibold ${
              category.isActive ? '' : 'grayscale'
            }`}
            style={{ backgroundColor: category.color }}
          >
            <span className="text-lg">{category.icon}</span>
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h3 className={`font-medium ${category.isActive ? 'text-gray-800' : 'text-gray-500'}`}>
                {category.name}
              </h3>
              <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                category.isActive 
                  ? 'bg-green-100 text-green-800' 
                  : 'bg-gray-100 text-gray-600'
              }`}>
                {category.isActive ? 'Active' : 'Inactive'}
              </span>
            </div>
            <p className="text-xs text-gray-500">ID: {category.id}</p>
          </div>
        </div>
        
        <div className="flex space-x-2">
          <button
            onClick={() => startEditing(category)}
            disabled={!category.isActive}
            className={`p-2 rounded-lg transition-all ${
              category.isActive 
                ? 'text-gray-600 hover:text-purple-600 hover:bg-purple-50' 
                : 'text-gray-400 cursor-not-allowed'
            }`}
            title={category.isActive ? "Edit category" : "Cannot edit inactive category"}
          >
            <Edit3 className="h-4 w-4" />
          </button>
          <button
            onClick={() => handleToggleCategoryStatus(category.id, category.name, category.isActive)}
            className={`p-2 rounded-lg transition-all ${
              category.isActive 
                ? 'text-gray-600 hover:text-orange-600 hover:bg-orange-50' 
                : 'text-gray-600 hover:text-green-600 hover:bg-green-50'
            }`}
            title={category.isActive ? "Deactivate category" : "Activate category"}
          >
            {category.isActive ? (
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728L5.636 5.636m12.728 12.728L5.636 5.636" />
              </svg>
            ) : (
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            )}
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto">
      {/* Header */}
      <div className="flex items-center justify-between p-6 border-b border-gray-200 sticky top-0 bg-white z-10">
        <h2 className="text-2xl font-bold text-gray-800 flex items-center">
          <Tag className="h-6 w-6 mr-2 text-purple-600" />
          Category Management
        </h2>
        <button
          onClick={onClose}
          className="text-gray-500 hover:text-gray-700 transition-colors p-2 rounded-lg hover:bg-gray-100"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Messages */}
      {(error || success) && (
        <div className="p-6 border-b">
          {error && (
            <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg mb-4">
              {error}
            </div>
          )}
          {success && (
            <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded-lg mb-4">
              {success}
            </div>
          )}
        </div>
      )}

      {/* Content */}
      <div className="p-6">
        {loading && (
          <div className="text-center py-8">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600"></div>
            <p className="mt-2 text-gray-600">Loading...</p>
          </div>
        )}

        {!loading && (
          <>
            {/* Add Category Button */}
            <div className="mb-6">
              {!showCreateForm && (
                <button
                  onClick={startCreating}
                  className="w-full p-4 border-2 border-dashed border-gray-300 rounded-xl hover:border-purple-400 hover:bg-purple-50 transition-all duration-200 flex items-center justify-center space-x-2 text-gray-600 hover:text-purple-600"
                >
                  <Plus className="h-5 w-5" />
                  <span className="font-medium">Create New Category</span>
                </button>
              )}
            </div>

            {/* Create Category Form */}
            {showCreateForm && (
              <div className="mb-6">
                <CategoryForm
                  key="create-form"
                  category={initialCategory}
                  isNew={true}
                  onSave={handleCreateCategory}
                  onCancel={cancelCreating}
                />
              </div>
            )}

            {/* Filter Buttons */}
            <div className="mb-6">
              <div className="flex space-x-2">
                <button
                  onClick={() => setCategoryFilter('all')}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                    categoryFilter === 'all'
                      ? 'bg-purple-600 text-white'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  All ({categories.length})
                </button>
                <button
                  onClick={() => setCategoryFilter('active')}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                    categoryFilter === 'active'
                      ? 'bg-green-600 text-white'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  Active ({categories.filter(c => c.isActive).length})
                </button>
                <button
                  onClick={() => setCategoryFilter('inactive')}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                    categoryFilter === 'inactive'
                      ? 'bg-orange-600 text-white'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  Inactive ({categories.filter(c => !c.isActive).length})
                </button>
              </div>
            </div>

            {/* Categories Grid */}
            {(() => {
              const filteredCategories = categories.filter(category => {
                if (categoryFilter === 'active') return category.isActive;
                if (categoryFilter === 'inactive') return !category.isActive;
                return true; // 'all'
              });

              if (filteredCategories.length === 0) {
                return (
                  <div className="text-center py-12">
                    <Palette className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-600 mb-2">
                      {categoryFilter === 'all' ? 'No Categories Yet' : `No ${categoryFilter} Categories`}
                    </h3>
                    <p className="text-gray-500">
                      {categoryFilter === 'all' 
                        ? 'Create your first category to get started with expense tracking.'
                        : `No ${categoryFilter} categories found.`}
                    </p>
                  </div>
                );
              }

              return (
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-gray-800 mb-4">
                    {categoryFilter === 'all' 
                      ? `Your Categories (${filteredCategories.length})`
                      : `${categoryFilter.charAt(0).toUpperCase() + categoryFilter.slice(1)} Categories (${filteredCategories.length})`}
                  </h3>
                  
                  {filteredCategories.map((category) => (
                    <div key={category.id}>
                      {editingCategory && editingCategory.id === category.id ? (
                        <CategoryForm
                          key={`edit-form-${category.id}`}
                          category={editingCategory}
                          isNew={false}
                          onSave={(data) => handleUpdateCategory(category.id, data)}
                          onCancel={cancelEditing}
                        />
                      ) : (
                        <CategoryCard category={category} />
                      )}
                    </div>
                  ))}
                </div>
              );
            })()}
          </>
        )}
      </div>

      {/* Footer */}
      <div className="flex justify-center p-6 border-t bg-gray-50">
        <button
          onClick={onClose}
          className="px-6 py-2 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-lg hover:shadow-lg transition-all duration-300"
        >
          Done
        </button>
      </div>
    </div>
  );
};

export default CategoryManagement;