export default function PrivacyPolicy() {
  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-4">Privacy Policy</h1>
      <p className="mb-4">
        At Minesweeper, we take your privacy seriously. This policy describes how we collect, use, and protect your personal information:
      </p>
      <ol className="list-decimal list-inside mb-4">
        <li className="mb-2">We collect your email address for account creation and communication purposes.</li>
        <li className="mb-2">We store your game progress and scores to provide leaderboard functionality.</li>
        <li className="mb-2">We use cookies to keep you logged in and remember your preferences.</li>
        <li className="mb-2">We do not sell or share your personal information with third parties.</li>
        <li className="mb-2">You can request deletion of your account and associated data at any time.</li>
      </ol>
      <p>
        For any privacy-related inquiries, please contact us at privacy@minesweeper.com.
      </p>
    </div>
  )
}

