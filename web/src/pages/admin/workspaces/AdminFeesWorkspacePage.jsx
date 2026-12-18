import { useSearchParams } from 'react-router-dom';
import { CreditCard, CurrencyInr, FileText } from '@phosphor-icons/react';
import { AdminWorkspaceTabs } from '../../../components/AdminWorkspaceTabs.jsx';
import { FeesVerificationTab } from '../students/FeesVerificationTab.jsx';
import { FeeStatementsTab } from '../students/FeeStatementsTab.jsx';
import { AdminPaymentGatewayPage } from '../AdminPaymentGatewayPage.jsx';

const TABS = [
  { key: 'verifications', label: 'Fee Records & Verifications', icon: CurrencyInr },
  { key: 'statements', label: 'Official Fee Statements (PDF)', icon: FileText },
  { key: 'gateway', label: 'Payment Gateway (UPI/Bank/QR)', icon: CreditCard },
];

export function AdminFeesWorkspacePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedTab = searchParams.get('tab');
  const activeTab = TABS.some((t) => t.key === requestedTab) ? requestedTab : 'verifications';

  const handleTabChange = (nextTab) => {
    setSearchParams({ tab: nextTab });
  };

  return (
    <section className="space-y-5">
      <AdminWorkspaceTabs
        title="Fees & Payments Hub"
        subtitle="Assign fee demands, record offline payments, approve online proofs, issue statements, and configure UPI/Bank QR"
        tabs={TABS}
        activeTab={activeTab}
        onTabChange={handleTabChange}
      />

      {activeTab === 'verifications' && <FeesVerificationTab />}
      {activeTab === 'statements' && <FeeStatementsTab />}
      {activeTab === 'gateway' && <AdminPaymentGatewayPage embedded />}
    </section>
  );
}
