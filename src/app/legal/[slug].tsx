import { useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Body, Screen, Title } from '@/components/ui';
import { LEGAL_VERSION } from '@/lib/flags';
import { useAppStore } from '@/store/app-store';

const copy = {
  terms: {
    vi: `Phiên bản ${LEGAL_VERSION}. Người dùng chịu trách nhiệm với lịch trình tự tạo. Nội dung đăng tải thuộc về tác giả. Dịch vụ mô phỏng và giá chỉ mang tính tham khảo.`,
    en: `Version ${LEGAL_VERSION}. Travelers are responsible for itineraries they create. Published content remains owned by its author. Simulations and prices are estimates.`,
    ja: `バージョン${LEGAL_VERSION}。作成した旅程の責任は利用者にあります。公開した内容の権利は作者に残ります。シミュレーションと価格は参考情報です。`,
  },
  privacy: {
    vi: `Phiên bản ${LEGAL_VERSION}. Ứng dụng lưu tài khoản, lịch trình, tùy chọn và bằng chứng đồng ý. Dữ liệu có thể được xử lý trên máy chủ Firebase, Supabase và Brevo ở nước ngoài. Người dùng có thể xem, sửa, tải và xóa dữ liệu, đồng thời rút lại sự đồng ý theo từng mục đích.`,
    en: `Version ${LEGAL_VERSION}. The app stores account, itinerary, preference, and consent records. Data may be processed on Firebase, Supabase, and Brevo servers abroad. Users can view, edit, download, and delete their data, and withdraw consent for each purpose.`,
    ja: `バージョン${LEGAL_VERSION}。アプリはアカウント、旅程、設定、同意記録を保存します。データは国外のFirebase、Supabase、Brevoで処理される場合があります。利用者はデータの閲覧、編集、ダウンロード、削除と、目的ごとの同意撤回ができます。`,
  },
  disclaimer: {
    vi: `Phiên bản ${LEGAL_VERSION}. Mô phỏng, giá, giờ mở cửa, thời tiết và đề xuất chỉ mang tính tham khảo. Định tuyến miễn phí không gồm giao thông trực tiếp.`,
    en: `Version ${LEGAL_VERSION}. Simulations, prices, opening hours, weather, and suggestions are estimates. Free routing does not include live traffic.`,
    ja: `バージョン${LEGAL_VERSION}。シミュレーション、価格、営業時間、天気、提案は参考情報です。無料の経路検索にリアルタイム交通は含まれません。`,
  },
  complaint: {
    vi: `Phiên bản ${LEGAL_VERSION}. Gửi báo cáo nội dung sai hoặc vi phạm từ hồ sơ. Quản trị viên xem xét, ẩn hoặc gỡ nội dung khi cần và lưu lý do xử lý.`,
    en: `Version ${LEGAL_VERSION}. Report incorrect or violating content from the profile. An administrator reviews, hides, or removes content when needed and records the reason.`,
    ja: `バージョン${LEGAL_VERSION}。誤情報や違反内容はプロフィールから報告できます。管理者は確認し、必要に応じて非表示または削除し、理由を記録します。`,
  },
} as const;

export default function LegalScreen() {
  const { slug } = useLocalSearchParams<{ slug: keyof typeof copy }>();
  const { t } = useTranslation();
  const locale = useAppStore((state) => state.locale);
  const page = copy[slug] ?? copy.disclaimer;
  const titleKey = slug === 'terms' || slug === 'privacy' || slug === 'complaint' ? `legal.${slug}` : 'legal.disclaimer';

  return (
    <Screen>
      <SafeAreaView style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
          <Title>{t(titleKey)}</Title>
          <Body>{page[locale]}</Body>
        </ScrollView>
      </SafeAreaView>
    </Screen>
  );
}
