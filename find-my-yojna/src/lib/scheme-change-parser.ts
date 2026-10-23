import type { SchemeChangeDetails, ParsedChangeItem } from '../components/voice-assistant/VoiceSchemeChangeNoticeCard';

export function parseSchemeChangeNotice(
  notifId: string,
  schemeId: string,
  schemeTitle: string,
  rawMessage: string,
  category?: string,
  portalUrl?: string
): SchemeChangeDetails {
  // Extract scheme title from message if not provided
  let title = schemeTitle;
  if (!title) {
    const titleMatch = rawMessage.match(/tracking \(([^)]+)\)/i) || rawMessage.match(/योजना: ([^,।\n]+)/);
    if (titleMatch && titleMatch[1]) {
      title = titleMatch[1].trim();
    } else {
      title = 'Government Welfare Scheme';
    }
  }

  // Extract change details from within parentheses or after colon
  let changeChunk = '';
  const parenMatch = rawMessage.match(/\(([^)]+updated[^)]*)\)/i) || rawMessage.match(/\(([^)]+changed[^)]*)\)/i);
  if (parenMatch && parenMatch[1]) {
    changeChunk = parenMatch[1];
  } else {
    const colonMatch = rawMessage.match(/:\s*([^।\n]+)/);
    if (colonMatch && colonMatch[1]) {
      changeChunk = colonMatch[1].replace(/Please review.*/i, '').replace(/विवरण सुनने.*/i, '').trim();
    } else {
      changeChunk = rawMessage;
    }
  }

  const clauses = changeChunk
    .split(/[;|,]/)
    .map((c) => c.trim())
    .filter((c) => c.length > 2 && !c.toLowerCase().startsWith('update to a scheme'));

  const parsedChanges: ParsedChangeItem[] = [];
  const spokenClausesEn: string[] = [];
  const spokenClausesHi: string[] = [];

  for (const clause of clauses) {
    const cl = clause.toLowerCase();
    if (cl.includes('eligibility') || cl.includes('पात्रता')) {
      parsedChanges.push({
        icon: '🎯',
        titleEn: 'Eligibility Criteria Revised',
        titleHi: 'पात्रता मानदंडों में संशोधन',
        detailEn: 'Age limits, income thresholds, or demographic rules have been officially revised by the department.',
        detailHi: 'विभाग द्वारा आयु सीमा, आय सीमा अथवा पात्रता के नियमों में बदलाव किया गया है।',
      });
      spokenClausesEn.push('the eligibility criteria have been revised');
      spokenClausesHi.push('पात्रता मानदंडों में बदलाव हुआ है');
    } else if (cl.includes('deadline') || cl.includes('timeline') || cl.includes('समय-सीमा') || cl.includes('तिथि') || cl.includes('date')) {
      parsedChanges.push({
        icon: '📅',
        titleEn: 'Application Deadline & Timeline Updated',
        titleHi: 'आवेदन की अंतिम तिथि एवं समय-सीमा अपडेट',
        detailEn: 'Submission cutoffs, phase dates, or verification schedules have been modified.',
        detailHi: 'आवेदन जमा करने की अंतिम तिथि अथवा सत्यापन प्रक्रिया की तिथियां बदल दी गई हैं।',
      });
      spokenClausesEn.push('the application deadline and timeline have been updated');
      spokenClausesHi.push('आवेदन की अंतिम तिथि और समय-सीमा अपडेट की गई है');
    } else if (cl.includes('benefit') || cl.includes('subsidy') || cl.includes('सब्सिडी') || cl.includes('राशि') || cl.includes('सहायता')) {
      parsedChanges.push({
        icon: '💰',
        titleEn: 'Benefit & Subsidy Terms Updated',
        titleHi: 'लाभ राशि एवं सहायता नियम अपडेट',
        detailEn: 'Financial assistance amounts, grant rates, or coverage benefits have been updated.',
        detailHi: 'वित्तीय सहायता, सब्सिडी प्रतिशत अथवा सहायता राशि के नियमों में संशोधन हुआ है।',
      });
      spokenClausesEn.push('benefit amounts and assistance terms have been updated');
      spokenClausesHi.push('योजना के लाभ और सहायता राशि में बदलाव किया गया है');
    } else if (cl.includes('document') || cl.includes('kyc') || cl.includes('दस्तावेज़') || cl.includes('प्रमाण')) {
      parsedChanges.push({
        icon: '📄',
        titleEn: 'Mandatory Documents Checklist Updated',
        titleHi: 'आवश्यक दस्तावेज़ों की सूची में बदलाव',
        detailEn: 'Mandatory certificates, proof requirements, or verification procedures were revised.',
        detailHi: 'अनिवार्य प्रमाण पत्रों अथवा दस्तावेज़ सत्यापन के निर्देशों में बदलाव हुआ है।',
      });
      spokenClausesEn.push('required documents and verification instructions have changed');
      spokenClausesHi.push('आवश्यक दस्तावेज़ों और सत्यापन निर्देशों में बदलाव हुआ है');
    } else {
      parsedChanges.push({
        icon: 'ℹ️',
        titleEn: 'Official Policy Guidelines Revised',
        titleHi: 'आधिकारिक दिशा-निर्देशों में संशोधन',
        detailEn: clause.replace(/admin knowledge update/i, 'administrative policy update').trim(),
        detailHi: 'विभागीय नॉलेज स्टोर में योजना के नए निर्देश अपडेट किए गए हैं।',
      });
      spokenClausesEn.push('official guidelines have been updated');
      spokenClausesHi.push('नए दिशा-निर्देश जारी किए गए हैं');
    }
  }

  // Ensure at least one clear parsed change
  if (parsedChanges.length === 0) {
    parsedChanges.push({
      icon: '⚠️',
      titleEn: 'Scheme Policy Modification',
      titleHi: 'योजना नीति में संशोधन',
      detailEn: 'Administrative guidelines have been updated. Please review instructions.',
      detailHi: 'योजना के नियमों में नया बदलाव प्रकाशित हुआ है। कृपया विवरण जांचें।',
    });
    spokenClausesEn.push('administrative guidelines and rules have been updated');
    spokenClausesHi.push('योजना के नियमों में नया बदलाव प्रकाशित हुआ है');
  }

  const joinedEn = spokenClausesEn.join(' and ');
  const joinedHi = spokenClausesHi.join(' और ');

  const spokenExplanationEn = `Scheme change notice for ${title}. Here is what has changed: ${joinedEn}. Please review your application to verify you remain eligible.`;
  const spokenExplanationHi = `आपकी ट्रैक की गई योजना ${title} में परिवर्तन सूचना। जानिए क्या बदला है: ${joinedHi}। कृपया अपने आवेदन की जांच करें ताकि आपकी पात्रता सुनिश्चित रहे।`;

  return {
    id: notifId,
    schemeId,
    schemeTitle: title,
    category,
    rawMessage,
    parsedChanges,
    spokenExplanationEn,
    spokenExplanationHi,
    noticeDate: new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }),
    officialPortalUrl: portalUrl || (schemeId === 'pmkvy' ? 'https://www.pmkvyofficial.org' : undefined),
  };
}
