export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-white px-4 py-16">
      <div className="mx-auto max-w-[720px]">
        <h1 className="mb-2 text-[28px] font-bold tracking-tight text-[#0F1117]">개인정보처리방침</h1>
        <p className="mb-10 text-[14px] text-[#9DA3AE]">시행일: 2026-03-30</p>

        <p className="mb-10 text-[14px] leading-relaxed text-[#5C6370]">
          ApplyNote(이하 &quot;회사&quot; 또는 &quot;서비스&quot;)는 이용자의 개인정보를 중요하게 생각하며, 관련 법령에 따라 개인정보를 적법하고 안전하게 처리합니다. 본 개인정보처리방침은 회사가 어떤 정보를 수집하고, 어떤 목적으로 이용하며, 어떻게 보관·보호하는지를 설명합니다.
        </p>

        <Section title="1. 수집하는 개인정보 항목">
          <p className="mb-3">회사는 서비스 제공 과정에서 다음과 같은 정보를 수집할 수 있습니다.</p>
          <SubSection title="1) 회원가입 및 로그인 시">
            <ul>
              <li>- 이메일 주소</li>
              <li>- 이름 또는 프로필명</li>
              <li>- 인증 제공자로부터 전달받은 계정 식별 정보</li>
              <li>- 프로필 이미지(제공되는 경우)</li>
            </ul>
          </SubSection>
          <SubSection title="2) 서비스 이용 시 이용자가 직접 입력하는 정보">
            <ul>
              <li>- 지원 회사명, 직무명, 공고 URL, 공고 요약</li>
              <li>- 지원 단계, 결과 상태, 마감일, 지원일, 메모</li>
              <li>- 일정 제목, 설명, 시작/종료 일시</li>
              <li>- 이력서, 자기소개서, 면접 노트, 기타 지원 자료</li>
              <li>- 자기소개서 질문/답변 항목</li>
              <li>- 자료 태그, 연결 정보, 활동 정보</li>
            </ul>
          </SubSection>
          <SubSection title="3) 자동으로 생성되거나 수집될 수 있는 정보">
            <ul>
              <li>- 로그인 및 접속 기록</li>
              <li>- 서비스 이용 기록</li>
              <li>- 브라우저/기기 정보</li>
              <li>- IP 주소, 쿠키 또는 세션 관련 정보</li>
              <li>- 알림 읽음 여부, 최근 활동 기록</li>
            </ul>
          </SubSection>
        </Section>

        <Section title="2. 개인정보의 수집 및 이용 목적">
          <p className="mb-2">회사는 수집한 개인정보를 아래 목적 범위 내에서 이용합니다.</p>
          <ul>
            <li>- 회원 식별 및 로그인 인증 처리</li>
            <li>- 지원 관리, 일정 관리, 자료 저장 및 연결 기능 제공</li>
            <li>- 대시보드, 활동 내역, 알림, 분석 기능 제공</li>
            <li>- 공고 URL 파싱 및 관련 정보 정리 기능 제공</li>
            <li>- 서비스 운영, 유지보수, 오류 대응, 보안 관리</li>
            <li>- 고객 문의 응대 및 공지 전달</li>
            <li>- 서비스 개선 및 이용 경험 향상을 위한 통계적 분석</li>
          </ul>
        </Section>

        <Section title="3. 개인정보 보유 및 이용기간">
          <ul>
            <li>- 회사는 개인정보를 수집·이용 목적이 달성될 때까지 보관합니다.</li>
            <li>- 이용자가 탈퇴를 요청한 경우, 관련 법령 또는 내부 정책에 따라 일정 기간 보관이 필요한 정보를 제외하고 지체 없이 파기합니다.</li>
            <li>- 아래와 같은 정보는 서비스 운영 및 법적 의무 이행을 위해 일정 기간 보관될 수 있습니다.
              <ul className="mt-1 ml-4 space-y-1">
                <li>· 접속 로그, 이용 기록</li>
                <li>· 분쟁 대응을 위한 최소한의 기록</li>
                <li>· 관련 법령상 보관이 필요한 정보</li>
              </ul>
            </li>
          </ul>
        </Section>

        <Section title="4. 개인정보의 제3자 제공">
          <p className="mb-2">회사는 이용자의 개인정보를 원칙적으로 제3자에게 제공하지 않습니다. 다만, 아래의 경우에는 예외적으로 제공될 수 있습니다.</p>
          <ul>
            <li>- 이용자가 사전에 동의한 경우</li>
            <li>- 법령에 따라 제출 의무가 있는 경우</li>
            <li>- 수사기관, 법원, 행정기관 등의 적법한 요청이 있는 경우</li>
          </ul>
        </Section>

        <Section title="5. 개인정보 처리 위탁">
          <p className="mb-2">회사는 서비스 운영을 위해 아래와 같은 외부 서비스 제공자에게 일부 업무를 위탁할 수 있습니다.</p>
          <ul>
            <li>- Supabase (인증, 데이터 저장)</li>
            <li>- Vercel (호스팅)</li>
            <li>- Google (소셜 로그인)</li>
          </ul>
          <p>회사는 위탁이 필요한 경우 관련 법령에 따라 수탁자를 관리·감독합니다.</p>
        </Section>

        <Section title="6. 개인정보의 파기">
          <p className="mb-2">회사는 개인정보 보유기간이 경과하거나 처리 목적이 달성된 경우, 지체 없이 해당 정보를 파기합니다.</p>
          <p className="mb-1 font-medium text-[#0F1117]">파기 방법</p>
          <ul>
            <li>- 전자적 파일 형태: 복구가 어렵도록 안전한 방식으로 삭제</li>
            <li>- 문서 형태: 분쇄 또는 소각 등 방식으로 파기</li>
          </ul>
        </Section>

        <Section title="7. 이용자의 권리">
          <p className="mb-2">이용자는 언제든지 자신의 개인정보에 대해 아래 권리를 행사할 수 있습니다.</p>
          <ul>
            <li>- 개인정보 열람 요청</li>
            <li>- 개인정보 정정 요청</li>
            <li>- 개인정보 삭제 요청</li>
            <li>- 처리 정지 요청</li>
            <li>- 회원 탈퇴 요청</li>
          </ul>
          <p className="mt-2">회사는 관련 법령에서 정한 사유가 없는 한 이용자의 요청에 성실히 응답합니다.</p>
        </Section>

        <Section title="8. 쿠키 및 유사 기술">
          <p className="mb-2">회사는 로그인 유지, 세션 관리, 보안, 이용 편의 향상 등을 위해 쿠키 또는 유사 기술을 사용할 수 있습니다.</p>
          <p>이용자는 브라우저 설정을 통해 쿠키 저장을 거부하거나 삭제할 수 있습니다. 다만 일부 기능 이용에 제한이 생길 수 있습니다.</p>
        </Section>

        <Section title="9. 개인정보 보호를 위한 조치">
          <p className="mb-2">회사는 개인정보의 안전성을 확보하기 위해 합리적인 수준의 보호 조치를 시행합니다.</p>
          <ul>
            <li>- 인증 및 접근 통제</li>
            <li>- 세션 기반 사용자 검증</li>
            <li>- 관리자 접근 제한</li>
            <li>- 저장 데이터 보호 조치</li>
            <li>- 로그 및 오류 모니터링</li>
            <li>- 취약점 대응 및 보안 업데이트</li>
          </ul>
          <p className="mt-2">다만, 인터넷 환경의 특성상 완전한 보안을 절대적으로 보장할 수는 없습니다.</p>
        </Section>

        <Section title="10. 아동의 개인정보">
          <p>회사는 원칙적으로 법령상 필요한 경우를 제외하고 아동의 개인정보를 의도적으로 수집하지 않습니다. 이용자가 법정대리인의 동의가 필요한 연령에 해당하는 경우 서비스 이용에 제한이 있을 수 있습니다.</p>
        </Section>

        <Section title="11. 개인정보처리방침의 변경">
          <p className="mb-2">회사는 법령, 서비스 내용, 운영 방식 변경에 따라 본 방침을 수정할 수 있습니다.</p>
          <p>중대한 변경이 있는 경우 시행일과 함께 사전에 서비스 내 공지 또는 연결 화면을 통해 안내합니다.</p>
        </Section>

        <Section title="12. 문의처">
          <p>개인정보 처리와 관련한 문의는 아래 연락처로 할 수 있습니다.</p>
          <p className="mt-2">이메일: <a href="mailto:applynoteapp@gmail.com" className="text-[#4F46E5] hover:underline">applynoteapp@gmail.com</a></p>
        </Section>
      </div>
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mb-8">
      <h2 className="mb-3 text-[16px] font-semibold text-[#0F1117]">{title}</h2>
      <div className="space-y-1.5 text-[14px] leading-relaxed text-[#5C6370]">
        {children}
      </div>
    </section>
  )
}

function SubSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mb-3">
      <p className="mb-1 font-medium text-[#0F1117]">{title}</p>
      <div className="ml-2 space-y-0.5">{children}</div>
    </div>
  )
}
