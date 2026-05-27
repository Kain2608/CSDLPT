import React, { createContext, useContext, useState } from 'react';

const SiteContext = createContext();

export const SiteProvider = ({ children }) => {
  const [currentSite, setCurrentSite] = useState('GLOBAL');
  const [siteInfo, setSiteInfo] = useState({
    GLOBAL: { name: 'Cơ sở Hà Đông', db: 'GLOBAL_DB', color: 'red' },
    SITE1: { name: 'Cơ sở Ngọc Trục', db: 'SITE1_DB', color: 'green' },
    SITE2: { name: 'Cơ sở Cầu Giấy', db: 'SITE2_DB', color: 'blue' }
  });

  const changeSite = (newSite) => {
    setCurrentSite(newSite);
  };

  return (
    <SiteContext.Provider value={{ 
      currentSite, 
      changeSite, 
      siteInfo,
      currentSiteInfo: siteInfo[currentSite]
    }}>
      {children}
    </SiteContext.Provider>
  );
};

export const useSite = () => {
  const context = useContext(SiteContext);
  if (!context) {
    throw new Error('useSite must be used within a SiteProvider');
  }
  return context;
};

export default SiteContext;
