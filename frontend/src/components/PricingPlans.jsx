import React from 'react';
import { Check, Sparkles, ArrowLeft } from 'lucide-react';

const PricingPlans = ({ onBack, currentPlan }) => {
  const plans = [
    { id:'starter', name:'Starter', price:29, features:['Up to 3 months of data','Basic AI insights','AI Chat (20 Q/day)','Single user','Email support'] },
    { id:'professional', name:'Professional', price:79, popular:true, features:['Up to 12 months','Advanced RAG AI','Unlimited AI Chat','Export reports','Priority support','Custom branding'] },
    { id:'enterprise', name:'Enterprise', price:199, features:['Unlimited data','Custom AI models','API access','Team collaboration','Dedicated manager','White-label','SSO'] },
  ];

  return (
    <div className="pricing-page">
      <button className="btn-back" onClick={onBack}><ArrowLeft size={18} /> Back</button>
      <div className="pricing-header">
        <Sparkles size={28} />
        <h2>Choose Your Plan</h2>
        <p>Scale your marketing intelligence with AI</p>
      </div>
      <div className="pricing-grid">
        {plans.map(plan => (
          <div key={plan.id} className={`pricing-card ${plan.popular?'popular':''} ${currentPlan===plan.id?'current':''}`}>
            {plan.popular && <div className="popular-badge">Most Popular</div>}
            <h3>{plan.name}</h3>
            <div className="pricing-price"><span className="currency">$</span><span className="amount">{plan.price}</span><span className="period">/mo</span></div>
            <ul>{plan.features.map((f,i)=><li key={i}><Check size={16}/>{f}</li>)}</ul>
            <button className={`pricing-btn ${plan.popular?'primary':''}`}>{currentPlan===plan.id?'Current Plan':'Get Started'}</button>
          </div>
        ))}
      </div>
    </div>
  );
};

export default PricingPlans;
