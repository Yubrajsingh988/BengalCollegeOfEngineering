import { Target, CheckCircle2, Zap } from 'lucide-react';

export default function WhyRecommended({ categoryScores = {}, skillBreakdown = {}, type = 'job' }) {
  if (type === 'job') {
    const { requiredSkills, experienceScore, resumeScore, projectsScore } = categoryScores;
    const missing = skillBreakdown?.requiredSkills?.missing || [];
    
    let text = "Recommended based on your profile.";
    let Icon = Target;
    let colorClass = "text-indigo-600 bg-indigo-50 border-indigo-100";

    if (requiredSkills >= 80 && resumeScore >= 70) {
      text = "Strong match: Your resume and skills strongly align with this role's requirements.";
      Icon = CheckCircle2;
      colorClass = "text-emerald-700 bg-emerald-50 border-emerald-100";
    } else if (missing.length > 0) {
      text = `Stretch goal: You meet some requirements, but are missing key skills like ${missing.slice(0, 2).join(', ')}.`;
      Icon = Zap;
      colorClass = "text-amber-700 bg-amber-50 border-amber-100";
    } else if (experienceScore >= 80) {
      text = "Solid fit: Your experience level is exactly what they are looking for.";
    } else if (projectsScore >= 70) {
      text = "Good match: Your projects demonstrate the hands-on skills needed here.";
    }

    return (
      <div className={`flex items-start gap-2 p-3 rounded-xl border ${colorClass} text-xs font-medium leading-relaxed`}>
        <Icon className="w-4 h-4 shrink-0 mt-0.5" />
        <p>{text}</p>
      </div>
    );
  }

  if (type === 'mentor') {
    const { domainMatch, availabilityScore, ratingScore } = categoryScores;
    
    let text = "This mentor aligns with your career goals.";
    let Icon = Target;
    let colorClass = "text-indigo-600 bg-indigo-50 border-indigo-100";

    if (domainMatch >= 80) {
      text = "Domain Expert: This mentor has deep experience in your target industry.";
      Icon = CheckCircle2;
      colorClass = "text-emerald-700 bg-emerald-50 border-emerald-100";
    } else if (availabilityScore >= 80) {
      text = "Available Now: This mentor has active slots available this week.";
    } else if (ratingScore >= 80) {
      text = "Highly Rated: This mentor has excellent feedback from previous mentees.";
    }

    return (
      <div className={`flex items-start gap-2 p-3 rounded-xl border ${colorClass} text-xs font-medium leading-relaxed`}>
        <Icon className="w-4 h-4 shrink-0 mt-0.5" />
        <p>{text}</p>
      </div>
    );
  }

  return null;
}
