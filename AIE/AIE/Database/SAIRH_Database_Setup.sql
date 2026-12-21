-- ============================================================================
-- SAIRH 2027 - Saudi 1st AI Summit in Radiology and Health Innovation
-- Database Creation & Schema Setup Script
-- Engine: Microsoft SQL Server 2019 / 2022
-- noinspection SqlResolve
-- noinspection SqlInsertValues
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Create Database
-- ----------------------------------------------------------------------------
IF NOT EXISTS (SELECT name FROM sys.databases WHERE name = N'SAIRH')
BEGIN
    CREATE DATABASE [SAIRH];
END
GO

USE [SAIRH];
GO

-- ============================================================================
-- 0. CLEAN SLATE: DROP EXISTING VIEWS, CONSTRAINTS, AND TABLES (IF EXIST)
-- ============================================================================
PRINT N'======================================================================';
PRINT N'SAIRH 2027: Dropping existing views, constraints, and tables (Clean Start)';
PRINT N'======================================================================';

-- 1. Drop all Views if they exist
IF OBJECT_ID(N'[dbo].[vw_SummitSpeakers]', N'V') IS NOT NULL DROP VIEW [dbo].[vw_SummitSpeakers];
IF OBJECT_ID(N'[dbo].[Judges]', N'V') IS NOT NULL DROP VIEW [dbo].[Judges];
IF OBJECT_ID(N'[dbo].[qryCountries]', N'V') IS NOT NULL DROP VIEW [dbo].[qryCountries];
IF OBJECT_ID(N'[dbo].[qryApiContactUs]', N'V') IS NOT NULL DROP VIEW [dbo].[qryApiContactUs];
GO

-- 2. Drop all Foreign Key constraints in dbo to prevent any drop-table blocks
DECLARE @dropFKs NVARCHAR(MAX) = N'';
SELECT @dropFKs += N'ALTER TABLE ' + QUOTENAME(s.name) + N'.' + QUOTENAME(t.name) 
                 + N' DROP CONSTRAINT ' + QUOTENAME(f.name) + N';' + CHAR(13)
FROM sys.foreign_keys f
INNER JOIN sys.tables t ON f.parent_object_id = t.object_id
INNER JOIN sys.schemas s ON t.schema_id = s.schema_id
WHERE s.name = 'dbo';
IF @dropFKs <> N'' EXEC sp_executesql @dropFKs;
GO

-- 3. Drop all Tables in reverse dependency order
IF OBJECT_ID(N'[dbo].[BoothVisits]', N'U') IS NOT NULL DROP TABLE [dbo].[BoothVisits];
IF OBJECT_ID(N'[dbo].[SurveyResponses]', N'U') IS NOT NULL DROP TABLE [dbo].[SurveyResponses];
IF OBJECT_ID(N'[dbo].[PasswordResetTokens]', N'U') IS NOT NULL DROP TABLE [dbo].[PasswordResetTokens];
IF OBJECT_ID(N'[dbo].[Booths]', N'U') IS NOT NULL DROP TABLE [dbo].[Booths];
IF OBJECT_ID(N'[dbo].[LoginAudit]', N'U') IS NOT NULL DROP TABLE [dbo].[LoginAudit];
IF OBJECT_ID(N'[dbo].[Attendees]', N'U') IS NOT NULL DROP TABLE [dbo].[Attendees];
IF OBJECT_ID(N'[dbo].[ContactInquiries]', N'U') IS NOT NULL DROP TABLE [dbo].[ContactInquiries];
IF OBJECT_ID(N'[dbo].[Sessions]', N'U') IS NOT NULL DROP TABLE [dbo].[Sessions];
IF OBJECT_ID(N'[dbo].[Speakers]', N'U') IS NOT NULL DROP TABLE [dbo].[Speakers];
IF OBJECT_ID(N'[dbo].[Countries]', N'U') IS NOT NULL DROP TABLE [dbo].[Countries];
GO

-- ----------------------------------------------------------------------------
-- 1. Lookup Table: Countries (for Registration & Profile forms)
-- ----------------------------------------------------------------------------
CREATE TABLE [dbo].[Countries] (
    [CountryID]        INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    [CountryCode]      VARCHAR(5) NOT NULL UNIQUE,
    [CountryNameEn]    NVARCHAR(100) NOT NULL,
    [CountryNameAr]    NVARCHAR(100) NOT NULL,
    [NationalityEn]    NVARCHAR(100) NOT NULL,
    [NationalityAr]    NVARCHAR(100) NOT NULL,
    [PathLocation]     NVARCHAR(255) NULL,
    [Sorting]          INT DEFAULT 99,
    [IsActive]         BIT DEFAULT 1
);
GO

-- Compatibility view for existing ASP.NET controls expecting 'qryCountries'
CREATE VIEW [dbo].[qryCountries] AS
SELECT 
    [CountryID],
    [CountryNameEn],
    [CountryNameAr],
    [NationalityEn],
    [NationalityAr],
    [PathLocation],
    [Sorting]
FROM [dbo].[Countries]
WHERE [IsActive] = 1;
GO

-- ----------------------------------------------------------------------------
-- 2. Speakers & Faculty Table (Speaker Profile Data Only)
-- ----------------------------------------------------------------------------
CREATE TABLE [dbo].[Speakers] (
    [SpeakerID]         INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    [FullNameEn]        NVARCHAR(150) NOT NULL,
    [FullNameAr]        NVARCHAR(150) NOT NULL,
    [JobTitleEn]        NVARCHAR(250) NULL,
    [JobTitleAr]        NVARCHAR(250) NULL,
    [OrganizationEn]    NVARCHAR(250) NULL,
    [OrganizationAr]    NVARCHAR(250) NULL,
    [Sector]            NVARCHAR(50) NOT NULL DEFAULT 'clinical',
    [SectorNameEn]      NVARCHAR(100) NULL,
    [SectorNameAr]      NVARCHAR(100) NULL,
    [Region]            NVARCHAR(50) NOT NULL DEFAULT 'national',
    [RegionNameEn]      NVARCHAR(100) NULL,
    [RegionNameAr]      NVARCHAR(100) NULL,
    [ImagePath]         NVARCHAR(500) NOT NULL DEFAULT '/Content/images/speakers/Speaker-Photo.png',
    [CvPdfPath]         NVARCHAR(500) NULL,
    [Flag]              NVARCHAR(20) NULL DEFAULT N'🇸🇦',
    [Initials]          NVARCHAR(10) NULL,
    [Sorting]           INT NOT NULL DEFAULT 0,
    [IsActive]          BIT NOT NULL DEFAULT 1
);
GO

CREATE INDEX IX_Speakers_Sorting ON [dbo].[Speakers]([Sorting]);
GO

-- Compatibility view for existing legacy pages expecting 'Judges'
CREATE VIEW [dbo].[Judges] AS
SELECT 
    [SpeakerID] AS [ID],
    [SpeakerID],
    [FullNameEn] AS [NameEn],
    [FullNameAr] AS [NameAr],
    [JobTitleEn] AS [PositionEn],
    [JobTitleAr] AS [PositionAr],
    [OrganizationEn],
    [OrganizationAr],
    [ImagePath],
    [CvPdfPath] AS [PdfPath],
    [ImagePath] AS [PdfImage],
    [Sorting]
FROM [dbo].[Speakers]
WHERE [IsActive] = 1;
GO

-- ----------------------------------------------------------------------------
-- 3. Sessions Table (Foreign Key references dbo.Speakers)
-- ----------------------------------------------------------------------------
CREATE TABLE [dbo].[Sessions] (
    [SessionID]         INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    [SpeakerID]         INT NULL,
    [TitleEn]           NVARCHAR(500) NOT NULL,
    [TitleAr]           NVARCHAR(500) NOT NULL,
    [Track]             NVARCHAR(50) NOT NULL DEFAULT 'track-a',
    [TrackNameEn]       NVARCHAR(200) NULL,
    [TrackNameAr]       NVARCHAR(200) NULL,
    [RoomEn]            NVARCHAR(100) NOT NULL,
    [RoomAr]            NVARCHAR(100) NOT NULL,
    [DayNumber]         INT NOT NULL DEFAULT 1,
    [StartTime]         VARCHAR(20) NULL DEFAULT '09:00 AM',
    [EndTime]           VARCHAR(20) NULL DEFAULT '09:40 AM',
    [StartDateTime]     DATETIME NULL DEFAULT '2027-03-29 09:00:00',
    [EndDateTime]       DATETIME NULL DEFAULT '2027-03-29 09:40:00',
    [RoleEn]            NVARCHAR(100) NOT NULL DEFAULT 'Speaker',
    [RoleAr]            NVARCHAR(100) NOT NULL DEFAULT N'متحدث',
    [DescriptionEn]     NVARCHAR(MAX) NULL,
    [DescriptionAr]     NVARCHAR(MAX) NULL,
    [Sorting]           INT NOT NULL DEFAULT 0,
    [IsActive]          BIT NOT NULL DEFAULT 1,

    CONSTRAINT FK_Sessions_Speakers FOREIGN KEY ([SpeakerID]) 
        REFERENCES [dbo].[Speakers]([SpeakerID]) 
        ON DELETE SET NULL
        ON UPDATE CASCADE
);
GO

CREATE INDEX IX_Sessions_SpeakerID ON [dbo].[Sessions]([SpeakerID]);
CREATE INDEX IX_Sessions_Track ON [dbo].[Sessions]([Track]);
CREATE INDEX IX_Sessions_DayNumber ON [dbo].[Sessions]([DayNumber]);
GO

-- View joining Speakers and Sessions
CREATE VIEW [dbo].[vw_SummitSpeakers] AS
SELECT 
    s.[SpeakerID],
    s.[FullNameEn],
    s.[FullNameAr],
    s.[JobTitleEn],
    s.[JobTitleAr],
    s.[OrganizationEn],
    s.[OrganizationAr],
    s.[ImagePath],
    s.[CvPdfPath],
    s.[Sector],
    s.[SectorNameEn],
    s.[SectorNameAr],
    s.[Region],
    s.[RegionNameEn],
    s.[RegionNameAr],
    s.[Flag],
    s.[Initials],
    s.[Sorting],
    s.[IsActive],
    sess.[SessionID],
    sess.[TitleEn] AS [LectureTitleEn],
    sess.[TitleAr] AS [LectureTitleAr],
    sess.[Track],
    sess.[TrackNameEn],
    sess.[TrackNameAr],
    sess.[RoomEn],
    sess.[RoomAr],
    sess.[DayNumber],
    sess.[StartTime],
    sess.[EndTime],
    sess.[StartDateTime],
    sess.[EndDateTime],
    sess.[RoleEn] AS [SessionRoleEn],
    sess.[RoleAr] AS [SessionRoleAr]
FROM [dbo].[Speakers] s
LEFT JOIN [dbo].[Sessions] sess ON s.[SpeakerID] = sess.[SpeakerID]
WHERE s.[IsActive] = 1;
GO

-- ----------------------------------------------------------------------------
-- 4. Attendees & Registration Pass Table
-- ----------------------------------------------------------------------------
CREATE TABLE [dbo].[Attendees] (
    [AttendeeID]        INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    [CountryID]         INT NULL,
    [FullName]          NVARCHAR(150) NOT NULL,
    [Email]             VARCHAR(100) NOT NULL UNIQUE,
    [PasswordHash]      NVARCHAR(256) NULL,
    [MobileNo]          VARCHAR(25) NULL,
    [Organization]      NVARCHAR(200) NULL,
    [JobTitle]          NVARCHAR(150) NULL,
    [Specialty]         NVARCHAR(150) NULL,
    [LinkedInUrl]       VARCHAR(300) NULL,
    [PassCode]          VARCHAR(50) NULL,
    [QrCodePath]        NVARCHAR(500) NULL,
    [IsCheckedIn]       BIT DEFAULT 0,
    [CheckedInAt]       DATETIME NULL,
    [RegisteredAt]      DATETIME DEFAULT GETDATE(),

    -- Website account / authentication (see Content/classes/AuthService.cs)
    -- PasswordHash format: PBKDF2-SHA512$iterations$salt$hash  (never store plaintext passwords)
    [UserLevel]         VARCHAR(20) NOT NULL CONSTRAINT DF_Attendees_UserLevel DEFAULT 'User',  -- 'User' or 'Admin'
    [IsBlocked]         BIT NOT NULL CONSTRAINT DF_Attendees_IsBlocked DEFAULT 0,
    [FailedLoginCount]  INT NOT NULL CONSTRAINT DF_Attendees_FailedLoginCount DEFAULT 0,
    [LockoutEndUtc]     DATETIME2 NULL,
    [LastLoginAtUtc]    DATETIME2 NULL,
    [HasCompletedSurvey] BIT NOT NULL CONSTRAINT DF_Attendees_HasCompletedSurvey DEFAULT 0,

    CONSTRAINT FK_Attendees_Countries FOREIGN KEY ([CountryID])
        REFERENCES [dbo].[Countries]([CountryID])
        ON DELETE SET NULL
);

CREATE INDEX IX_Attendees_Email ON [dbo].[Attendees]([Email]);
CREATE UNIQUE NONCLUSTERED INDEX IX_Attendees_PassCode ON [dbo].[Attendees]([PassCode]) WHERE [PassCode] IS NOT NULL;
GO

-- ----------------------------------------------------------------------------
-- 5. Login Audit Table (sign-in attempts; passwords are never logged)
-- ----------------------------------------------------------------------------
CREATE TABLE [dbo].[LoginAudit] (
    [LoginAuditID]      BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    [AttendeeID]        INT NULL,           -- NULL when the email is not registered
    [Email]             VARCHAR(100) NULL,
    [IpAddress]         VARCHAR(45) NULL,
    [UserAgent]         NVARCHAR(400) NULL,
    [Succeeded]         BIT NOT NULL,
    [FailureReason]     NVARCHAR(100) NULL,
    [CreatedAtUtc]      DATETIME2 NOT NULL CONSTRAINT DF_LoginAudit_CreatedAtUtc DEFAULT SYSUTCDATETIME()
);

CREATE INDEX IX_LoginAudit_AttendeeID ON [dbo].[LoginAudit]([AttendeeID], [CreatedAtUtc]);
GO

-- ----------------------------------------------------------------------------
-- 6. Contact Inquiries Table
-- ----------------------------------------------------------------------------
CREATE TABLE [dbo].[ContactInquiries] (
    [InquiryID]         INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    [FullName]          NVARCHAR(150) NOT NULL,
    [Email]             VARCHAR(100) NOT NULL,
    [MobileNo]          VARCHAR(25) NULL,
    [Message]           NVARCHAR(MAX) NOT NULL,
    [IsResolved]        BIT DEFAULT 0,
    [SubmittedAt]       DATETIME DEFAULT GETDATE()
);
GO

-- Compatibility view for existing pages expecting 'qryApiContactUs'
CREATE VIEW [dbo].[qryApiContactUs] AS
SELECT 
    [InquiryID] AS [ContactUsId],
    [FullName],
    [Email],
    [MobileNo],
    [Message]
FROM [dbo].[ContactInquiries];
GO

-- ============================================================================
-- SEED DATA: SAIRH 2027 Core Data
-- ============================================================================

-- Seed Countries
INSERT INTO [dbo].[Countries] ([CountryCode], [CountryNameEn], [CountryNameAr], [NationalityEn], [NationalityAr], [PathLocation], [Sorting])
VALUES 
('SA', N'Saudi Arabia', N'المملكة العربية السعودية', N'Saudi', N'سعودي', N'Content/images/flags/sa.png', 1),
('AE', N'United Arab Emirates', N'الإمارات العربية المتحدة', N'Emirati', N'إماراتي', N'Content/images/flags/ae.png', 2),
('BH', N'Bahrain', N'مملكة البحرين', N'Bahraini', N'بحريني', N'Content/images/flags/bh.png', 3),
('KW', N'Kuwait', N'دولة الكويت', N'Kuwaiti', N'كويتي', N'Content/images/flags/kw.png', 4),
('QA', N'Qatar', N'دولة قطر', N'Qatari', N'قطري', N'Content/images/flags/qa.png', 5),
('OM', N'Oman', N'سلطنة عمان', N'Omani', N'عماني', N'Content/images/flags/om.png', 6),
('EG', N'Egypt', N'جمهورية مصر العربية', N'Egyptian', N'مصري', N'Content/images/flags/eg.png', 7),
('US', N'United States', N'الولايات المتحدة الأمريكية', N'American', N'أمريكي', N'Content/images/flags/us.png', 8),
('GB', N'United Kingdom', N'المملكة المتحدة', N'British', N'بريطاني', N'Content/images/flags/gb.png', 9);
GO

-- 5. Insert Speakers Data (Profiles Only)
-- Generated by tools/apply-program-draft.mjs from Content/data/program-draft-2.json: edit that file, not these rows.
SET IDENTITY_INSERT [dbo].[Speakers] ON;
INSERT INTO [dbo].[Speakers] ([SpeakerID], [FullNameEn], [FullNameAr], [JobTitleEn], [JobTitleAr], [OrganizationEn], [OrganizationAr], [Sector], [SectorNameEn], [SectorNameAr], [Region], [RegionNameEn], [RegionNameAr], [ImagePath], [CvPdfPath], [Flag], [Initials], [Sorting], [IsActive])
VALUES (2, N'Dr. Eman Alshehri', N'د. إيمان الشهري', N'Assistant Professor, Computer Department', N'أستاذ مساعد، قسم الحاسب الآلي', N'Imam Abdulrahman Bin Faisal University', N'جامعة الإمام عبدالرحمن بن فيصل', N'academic', N'Academic & Universities', N'أكاديمي وجامعي', N'national', N'Saudi Arabia', N'المملكة العربية السعودية', N'/Content/images/speakers/Speaker-Photo.png', N'/Content/docs/speakers/Eman-Alshehri-CV.pdf', N'🇸🇦', N'EA', 1, 1);
INSERT INTO [dbo].[Speakers] ([SpeakerID], [FullNameEn], [FullNameAr], [JobTitleEn], [JobTitleAr], [OrganizationEn], [OrganizationAr], [Sector], [SectorNameEn], [SectorNameAr], [Region], [RegionNameEn], [RegionNameAr], [ImagePath], [CvPdfPath], [Flag], [Initials], [Sorting], [IsActive])
VALUES (5, N'Dr. Mostafa Youldash', N'د. مصطفى يلدش', N'Assistant Professor, Department Chairperson (Computer Engineering)', N'أستاذ مساعد، رئيس قسم هندسة الحاسب الآلي', N'Imam Abdulrahman Bin Faisal University, Dammam', N'جامعة الإمام عبدالرحمن بن فيصل - الدمام', N'academic', N'Academic & Universities', N'أكاديمي وجامعي', N'national', N'Saudi Arabia', N'المملكة العربية السعودية', N'/Content/images/speakers/Speaker-Photo.png', N'/Content/docs/speakers/Mustafa-Yoldash-CV.pdf', N'🇸🇦', N'MY', 2, 1);
INSERT INTO [dbo].[Speakers] ([SpeakerID], [FullNameEn], [FullNameAr], [JobTitleEn], [JobTitleAr], [OrganizationEn], [OrganizationAr], [Sector], [SectorNameEn], [SectorNameAr], [Region], [RegionNameEn], [RegionNameAr], [ImagePath], [CvPdfPath], [Flag], [Initials], [Sorting], [IsActive])
VALUES (31, N'Dr. Ibrahim Khormi', N'د. إبراهيم خرمي', NULL, NULL, NULL, NULL, N'clinical', NULL, NULL, N'national', NULL, NULL, N'/Content/images/speakers/Speaker-Photo.png', NULL, NULL, N'IK', 3, 1);
INSERT INTO [dbo].[Speakers] ([SpeakerID], [FullNameEn], [FullNameAr], [JobTitleEn], [JobTitleAr], [OrganizationEn], [OrganizationAr], [Sector], [SectorNameEn], [SectorNameAr], [Region], [RegionNameEn], [RegionNameAr], [ImagePath], [CvPdfPath], [Flag], [Initials], [Sorting], [IsActive])
VALUES (4, N'Dr. Aseel Aldawood', N'د. أسيل الداوود', N'KSA Leader, EMEA AI Center of Excellence', N'قائد المملكة لمركز التميز للذكاء الاصطناعي في أوروبا والشرق الأوسط وأفريقيا', N'EMEA AI Center of Excellence', N'مركز التميز للذكاء الاصطناعي (EMEA)', N'industry', N'Industry & AI Leadership', N'قطاع التقنية والذكاء الاصطناعي', N'national', N'Saudi Arabia', N'المملكة العربية السعودية', N'/Content/images/speakers/Speaker-Photo.png', N'/Content/docs/speakers/Aseel-Addawood-CV.pdf', N'🇸🇦', N'AA', 4, 1);
INSERT INTO [dbo].[Speakers] ([SpeakerID], [FullNameEn], [FullNameAr], [JobTitleEn], [JobTitleAr], [OrganizationEn], [OrganizationAr], [Sector], [SectorNameEn], [SectorNameAr], [Region], [RegionNameEn], [RegionNameAr], [ImagePath], [CvPdfPath], [Flag], [Initials], [Sorting], [IsActive])
VALUES (16, N'Dr. Abdulaziz Almulhim', N'د. عبدالعزيز الملحم', N'Vascular and Interventional Radiology Consultant', N'استشاري الأشعة التداخلية والقسطرة الوعائية', N'Eastern Province – Alahsa Health Cluster', N'تجمع الأحساء الصحي – المنطقة الشرقية', N'clinical', N'Hospitals & Healthcare', N'رعاية صحية ومستشفيات', N'national', N'Saudi Arabia', N'المملكة العربية السعودية', N'/Content/images/speakers/Abdulaziz-Almulhim-Photo.png', N'/Content/docs/speakers/Abdulaziz-AlMulhim-CV.pdf', N'🇸🇦', N'AA', 5, 1);
INSERT INTO [dbo].[Speakers] ([SpeakerID], [FullNameEn], [FullNameAr], [JobTitleEn], [JobTitleAr], [OrganizationEn], [OrganizationAr], [Sector], [SectorNameEn], [SectorNameAr], [Region], [RegionNameEn], [RegionNameAr], [ImagePath], [CvPdfPath], [Flag], [Initials], [Sorting], [IsActive])
VALUES (10, N'Moath Ameer', N'معاذ أمير', N'Medical Student', N'طالب بكلية الطب', N'Imam Abdulrahman Bin Faisal University', N'جامعة الإمام عبدالرحمن بن فيصل - كلية الطب', N'academic', N'Student Innovation', N'ابتكار طلابي', N'national', N'Saudi Arabia', N'المملكة العربية السعودية', N'/Content/images/speakers/Speaker-Photo.png', NULL, N'🇸🇦', N'MA', 6, 1);
INSERT INTO [dbo].[Speakers] ([SpeakerID], [FullNameEn], [FullNameAr], [JobTitleEn], [JobTitleAr], [OrganizationEn], [OrganizationAr], [Sector], [SectorNameEn], [SectorNameAr], [Region], [RegionNameEn], [RegionNameAr], [ImagePath], [CvPdfPath], [Flag], [Initials], [Sorting], [IsActive])
VALUES (33, N'Dr. Abdullah Aljughaiman', N'د. عبدالله الجغيمان', NULL, NULL, NULL, NULL, N'clinical', NULL, NULL, N'national', NULL, NULL, N'/Content/images/speakers/Speaker-Photo.png', NULL, NULL, N'AA', 7, 1);
INSERT INTO [dbo].[Speakers] ([SpeakerID], [FullNameEn], [FullNameAr], [JobTitleEn], [JobTitleAr], [OrganizationEn], [OrganizationAr], [Sector], [SectorNameEn], [SectorNameAr], [Region], [RegionNameEn], [RegionNameAr], [ImagePath], [CvPdfPath], [Flag], [Initials], [Sorting], [IsActive])
VALUES (26, N'Dr. Ali Alhailiy', N'د. علي الهيلي', N'Head of Radiology and Medical Imaging Department', N'رئيس قسم الأشعة والتصوير الطبي', N'Prince Sattam Bin AbdulAziz University', N'جامعة الأمير سطام بن عبدالعزيز', N'academic', N'Academic & Universities', N'أكاديمي وجامعي', N'national', N'Saudi Arabia', N'المملكة العربية السعودية', N'/Content/images/speakers/Ali-Alhaili-Photo.jpg', N'/Content/docs/speakers/Ali-Alhailiy-CV.pdf', N'🇸🇦', N'AA', 8, 1);
INSERT INTO [dbo].[Speakers] ([SpeakerID], [FullNameEn], [FullNameAr], [JobTitleEn], [JobTitleAr], [OrganizationEn], [OrganizationAr], [Sector], [SectorNameEn], [SectorNameAr], [Region], [RegionNameEn], [RegionNameAr], [ImagePath], [CvPdfPath], [Flag], [Initials], [Sorting], [IsActive])
VALUES (13, N'Dr. Mohammed Asiri', N'د. محمد عسيري', N'Assistant Professor', N'أستاذ مساعد', N'Taif University', N'جامعة الطائف', N'academic', N'Academic & Universities', N'أكاديمي وجامعي', N'national', N'Saudi Arabia', N'المملكة العربية السعودية', N'/Content/images/speakers/Mohammed-Asiri-Photo.jpeg', N'/Content/docs/speakers/Mohammed-Asiri-CV.pdf', N'🇸🇦', N'MA', 9, 1);
INSERT INTO [dbo].[Speakers] ([SpeakerID], [FullNameEn], [FullNameAr], [JobTitleEn], [JobTitleAr], [OrganizationEn], [OrganizationAr], [Sector], [SectorNameEn], [SectorNameAr], [Region], [RegionNameEn], [RegionNameAr], [ImagePath], [CvPdfPath], [Flag], [Initials], [Sorting], [IsActive])
VALUES (28, N'Prof. Mark McEntee', N'بروفيسور مارك ماكنتي', N'Vice Head of Learning and Teaching, UCC College of Medicine and Health', N'نائب رئيس التعليم والتعلم، كلية الطب والصحة بجامعة كورك', N'University College Cork, Ireland', N'كلية جامعة كورك - أيرلندا', N'international', N'International Faculty', N'هيئة تدريس دولية', N'international', N'Ireland', N'أيرلندا', N'/Content/images/speakers/Mark-McEntee-Photo.jpeg', N'/Content/docs/speakers/Mark-McEntee-CV.pdf', N'🇮🇪', N'MM', 10, 1);
INSERT INTO [dbo].[Speakers] ([SpeakerID], [FullNameEn], [FullNameAr], [JobTitleEn], [JobTitleAr], [OrganizationEn], [OrganizationAr], [Sector], [SectorNameEn], [SectorNameAr], [Region], [RegionNameEn], [RegionNameAr], [ImagePath], [CvPdfPath], [Flag], [Initials], [Sorting], [IsActive])
VALUES (30, N'Dr. Andrew England', N'د. أندرو إنغلاند', N'Senior Lecturer in Medical Imaging / Radiation Therapy', N'محاضر أول في التصوير الطبي والعلاج الإشعاعي', N'University College Cork, Ireland', N'كلية جامعة كورك - أيرلندا', N'international', N'International Faculty', N'هيئة تدريس دولية', N'international', N'Ireland', N'أيرلندا', N'/Content/images/speakers/Speaker-Photo.png', N'/Content/docs/speakers/Andrew-England-CV.pdf', N'🇮🇪', N'AE', 11, 1);
INSERT INTO [dbo].[Speakers] ([SpeakerID], [FullNameEn], [FullNameAr], [JobTitleEn], [JobTitleAr], [OrganizationEn], [OrganizationAr], [Sector], [SectorNameEn], [SectorNameAr], [Region], [RegionNameEn], [RegionNameAr], [ImagePath], [CvPdfPath], [Flag], [Initials], [Sorting], [IsActive])
VALUES (25, N'Dr. Rasha Alafaleg', N'د. رشا العفالق', N'Assistant Professor of Dental Education and Basic Oral Medical Science', N'أستاذ مساعد في تعليم طب الأسنان والعلوم الطبية الأساسية للفم', N'University of Qassim', N'جامعة القصيم', N'academic', N'Academic & Universities', N'أكاديمي وجامعي', N'national', N'Saudi Arabia', N'المملكة العربية السعودية', N'/Content/images/speakers/Rasha-Alafaleg-Photo.jpeg', N'/Content/docs/speakers/Rasha-Alafaleg-CV.pdf', N'🇸🇦', N'RA', 12, 1);
INSERT INTO [dbo].[Speakers] ([SpeakerID], [FullNameEn], [FullNameAr], [JobTitleEn], [JobTitleAr], [OrganizationEn], [OrganizationAr], [Sector], [SectorNameEn], [SectorNameAr], [Region], [RegionNameEn], [RegionNameAr], [ImagePath], [CvPdfPath], [Flag], [Initials], [Sorting], [IsActive])
VALUES (3, N'Ms. Fadwa AlBawardi, MSc', N'أ. فدوى البواردي', N'Founder and CEO', N'المؤسس والرئيس التنفيذي', N'FSAB Consulting', N'إف إس إيه بي للاستشارات', N'industry', N'Industry & Consulting', N'استشارات وتقنية', N'national', N'Saudi Arabia', N'المملكة العربية السعودية', N'/Content/images/speakers/Fadwa-AlBawardi-Photo.jpg', N'/Content/docs/speakers/Fadwa-AlBawardi-CV.pdf', N'🇸🇦', N'FB', 13, 1);
INSERT INTO [dbo].[Speakers] ([SpeakerID], [FullNameEn], [FullNameAr], [JobTitleEn], [JobTitleAr], [OrganizationEn], [OrganizationAr], [Sector], [SectorNameEn], [SectorNameAr], [Region], [RegionNameEn], [RegionNameAr], [ImagePath], [CvPdfPath], [Flag], [Initials], [Sorting], [IsActive])
VALUES (34, N'Dr. Qurain Alqurain', N'د. قرين القرين', N'Associate Professor of Magnetic Resonance Imaging', N'أستاذ مشارك في أشعة الرنين المغناطيسي', N'University of Hail', N'جامعة حائل', N'academic', N'Academic & Universities', N'أكاديمي وجامعي', N'national', NULL, NULL, N'/Content/images/speakers/Qurain-Alqurain-Photo.png', N'/Content/docs/speakers/Qurain-Alqurain-CV.pdf', NULL, N'QA', 14, 1);
INSERT INTO [dbo].[Speakers] ([SpeakerID], [FullNameEn], [FullNameAr], [JobTitleEn], [JobTitleAr], [OrganizationEn], [OrganizationAr], [Sector], [SectorNameEn], [SectorNameAr], [Region], [RegionNameEn], [RegionNameAr], [ImagePath], [CvPdfPath], [Flag], [Initials], [Sorting], [IsActive])
VALUES (11, N'Dr. Amna Kashgari', N'د. آمنة كاشقري', N'Head of Radiology AI Transformation, Medical Imaging Department', N'رئيسة التحول الرقمي للذكاء الاصطناعي في الأشعة، قسم التصوير الطبي', N'King Abdulaziz Medical City (MNGHA)', N'مدينة الملك عبدالعزيز الطبية - الحرس الوطني', N'clinical', N'Hospitals & Healthcare', N'رعاية صحية ومستشفيات', N'national', N'Saudi Arabia', N'المملكة العربية السعودية', N'/Content/images/speakers/Amna-Kashgari-Photo.jpg', N'/Content/docs/speakers/Amna-Kashgari-CV.pdf', N'🇸🇦', N'AK', 15, 1);
INSERT INTO [dbo].[Speakers] ([SpeakerID], [FullNameEn], [FullNameAr], [JobTitleEn], [JobTitleAr], [OrganizationEn], [OrganizationAr], [Sector], [SectorNameEn], [SectorNameAr], [Region], [RegionNameEn], [RegionNameAr], [ImagePath], [CvPdfPath], [Flag], [Initials], [Sorting], [IsActive])
VALUES (15, N'Dr. Abdulkarem Alqahtani', N'د. عبدالكريم القحطاني', N'Lecturer in Medical Ultrasound', N'محاضر في الموجات فوق الصوتية الطبية', N'Taibah University', N'جامعة طيبة', N'academic', N'Academic & Universities', N'أكاديمي وجامعي', N'national', N'Saudi Arabia', N'المملكة العربية السعودية', N'/Content/images/speakers/Abdulkareem-Alqahtani-Photo.jpeg', N'/Content/docs/speakers/Abdulkareem-Alqahtani-CV.pdf', N'🇸🇦', N'AA', 16, 1);
INSERT INTO [dbo].[Speakers] ([SpeakerID], [FullNameEn], [FullNameAr], [JobTitleEn], [JobTitleAr], [OrganizationEn], [OrganizationAr], [Sector], [SectorNameEn], [SectorNameAr], [Region], [RegionNameEn], [RegionNameAr], [ImagePath], [CvPdfPath], [Flag], [Initials], [Sorting], [IsActive])
VALUES (35, N'Dr. Hussain Alarfaj', N'د. حسين العرفج', N'Neuroradiology and Head & Neck Imaging Consultant', N'استشاري الأشعة العصبية وأشعة الرأس والعنق', N'King Fahad Specialist Hospital - Dammam', N'مستشفى الملك فهد التخصصي - الدمام', N'clinical', N'Hospitals & Healthcare', N'رعاية صحية ومستشفيات', N'national', NULL, NULL, N'/Content/images/speakers/Hussain-Alarfaj-Photo.jpg', N'/Content/docs/speakers/Hussain-Alarfaj-CV.pdf', NULL, N'HA', 17, 1);
INSERT INTO [dbo].[Speakers] ([SpeakerID], [FullNameEn], [FullNameAr], [JobTitleEn], [JobTitleAr], [OrganizationEn], [OrganizationAr], [Sector], [SectorNameEn], [SectorNameAr], [Region], [RegionNameEn], [RegionNameAr], [ImagePath], [CvPdfPath], [Flag], [Initials], [Sorting], [IsActive])
VALUES (22, N'Dr. Mohammede Alsaadi', N'د. محمد السعدي', N'Associate Professor in Radiology and Medical Imaging', N'أستاذ مشارك في الأشعة والتصوير الطبي', N'Prince Sattam bin Abdulaziz University', N'جامعة الأمير سطام بن عبدالعزيز', N'academic', N'Academic & Universities', N'أكاديمي وجامعي', N'national', N'Saudi Arabia', N'المملكة العربية السعودية', N'/Content/images/speakers/Mohammed-Saadi-Photo.jpeg', N'/Content/docs/speakers/Mohammed-Saadi-CV.pdf', N'🇸🇦', N'MA', 18, 1);
INSERT INTO [dbo].[Speakers] ([SpeakerID], [FullNameEn], [FullNameAr], [JobTitleEn], [JobTitleAr], [OrganizationEn], [OrganizationAr], [Sector], [SectorNameEn], [SectorNameAr], [Region], [RegionNameEn], [RegionNameAr], [ImagePath], [CvPdfPath], [Flag], [Initials], [Sorting], [IsActive])
VALUES (24, N'Dr. Amal Alsalamah', N'د. أمل السلامة', N'Head of Radiological Sciences Program', N'رئيسة برنامج العلوم الإشعاعية', N'Batterjee Medical College', N'كلية بترجي الطبية', N'academic', N'Academic & Innovation', N'أكاديمي وابتكار', N'national', N'Saudi Arabia', N'المملكة العربية السعودية', N'/Content/images/speakers/Amal-Alsalamah-Photo.jpeg', N'/Content/docs/speakers/Amal-Alsalamah-CV.pdf', N'🇸🇦', N'AA', 19, 1);
INSERT INTO [dbo].[Speakers] ([SpeakerID], [FullNameEn], [FullNameAr], [JobTitleEn], [JobTitleAr], [OrganizationEn], [OrganizationAr], [Sector], [SectorNameEn], [SectorNameAr], [Region], [RegionNameEn], [RegionNameAr], [ImagePath], [CvPdfPath], [Flag], [Initials], [Sorting], [IsActive])
VALUES (36, N'Dr. Maram Algarni', N'د. مرام القرني', NULL, NULL, NULL, NULL, N'clinical', NULL, NULL, N'national', NULL, NULL, N'/Content/images/speakers/Speaker-Photo.png', NULL, NULL, N'MA', 20, 1);
INSERT INTO [dbo].[Speakers] ([SpeakerID], [FullNameEn], [FullNameAr], [JobTitleEn], [JobTitleAr], [OrganizationEn], [OrganizationAr], [Sector], [SectorNameEn], [SectorNameAr], [Region], [RegionNameEn], [RegionNameAr], [ImagePath], [CvPdfPath], [Flag], [Initials], [Sorting], [IsActive])
VALUES (23, N'Dr. Oun Al-iedani', N'د. عون العيداني', N'Postdoctoral Researcher, MS Fellow, School of Biomedical Sciences and Pharmacy', N'باحث ما بعد الدكتوراه وزميل التصلب المتعدد، كلية العلوم الطبية الحيوية والصيدلة', N'University of Newcastle, Australia', N'جامعة نيوكاسل - أستراليا', N'international', N'International Research', N'أبحاث دولية', N'international', N'Australia', N'أستراليا', N'/Content/images/speakers/Oun-Aliedani-Photo.jpg', N'/Content/docs/speakers/Oun-Aliedani-CV.pdf', N'🇦🇺', N'OA', 21, 1);
SET IDENTITY_INSERT [dbo].[Speakers] OFF;
GO
-- 6. Insert Sessions Data (Linked via SpeakerID Foreign Key)
SET IDENTITY_INSERT [dbo].[Sessions] ON;
INSERT INTO [dbo].[Sessions] ([SessionID], [SpeakerID], [TitleEn], [TitleAr], [Track], [TrackNameEn], [TrackNameAr], [RoomEn], [RoomAr], [DayNumber], [StartTime], [EndTime], [StartDateTime], [EndDateTime], [RoleEn], [RoleAr], [Sorting], [IsActive])
VALUES (2, 2, N'Artificial Intelligence in Medical Imaging: From Data-Driven Insights to Clinical Impact', N'الذكاء الاصطناعي في التصوير الطبي: من الرؤى المعتمدة على البيانات إلى التأثير السريري', N'track-a', N'Track A – AI & Digital Technology Transformation', N'المسار أ – الذكاء الاصطناعي والتحول التقني الرقمي', N'Hall 1A', N'القاعة 1A', 1, N'09:00 AM', N'09:30 AM', '2027-03-28 09:00:00', '2027-03-28 09:30:00', N'Speaker', N'متحدث', 1, 1);
INSERT INTO [dbo].[Sessions] ([SessionID], [SpeakerID], [TitleEn], [TitleAr], [Track], [TrackNameEn], [TrackNameAr], [RoomEn], [RoomAr], [DayNumber], [StartTime], [EndTime], [StartDateTime], [EndDateTime], [RoleEn], [RoleAr], [Sorting], [IsActive])
VALUES (5, 5, N'Transforming Radiology with AI and Agentic AI', N'تحول طب الأشعة بالذكاء الاصطناعي والذكاء الاصطناعي الوكيل', N'track-a', N'Track A – AI & Digital Technology Transformation', N'المسار أ – الذكاء الاصطناعي والتحول التقني الرقمي', N'Hall 1A', N'القاعة 1A', 1, N'09:30 AM', N'10:00 AM', '2027-03-28 09:30:00', '2027-03-28 10:00:00', N'Speaker', N'متحدث', 2, 1);
INSERT INTO [dbo].[Sessions] ([SessionID], [SpeakerID], [TitleEn], [TitleAr], [Track], [TrackNameEn], [TrackNameAr], [RoomEn], [RoomAr], [DayNumber], [StartTime], [EndTime], [StartDateTime], [EndDateTime], [RoleEn], [RoleAr], [Sorting], [IsActive])
VALUES (31, 31, N'Artificial Intelligence in Radiology: From Image Acquisition to Clinical Decision-Making', N'الذكاء الاصطناعي في الأشعة: من اكتساب الصور إلى اتخاذ القرار السريري', N'track-a', N'Track A – AI & Digital Technology Transformation', N'المسار أ – الذكاء الاصطناعي والتحول التقني الرقمي', N'Hall 1A', N'القاعة 1A', 1, N'10:00 AM', N'10:30 AM', '2027-03-28 10:00:00', '2027-03-28 10:30:00', N'Speaker', N'متحدث', 3, 1);
INSERT INTO [dbo].[Sessions] ([SessionID], [SpeakerID], [TitleEn], [TitleAr], [Track], [TrackNameEn], [TrackNameAr], [RoomEn], [RoomAr], [DayNumber], [StartTime], [EndTime], [StartDateTime], [EndDateTime], [RoleEn], [RoleAr], [Sorting], [IsActive])
VALUES (4, 4, N'From AI Pilots to Clinical Impact', N'من المشاريع التجريبية للذكاء الاصطناعي إلى الأثر السريري الملموس', N'track-a', N'Track A – AI & Digital Technology Transformation', N'المسار أ – الذكاء الاصطناعي والتحول التقني الرقمي', N'Hall 1A', N'القاعة 1A', 1, N'11:00 AM', N'11:30 AM', '2027-03-28 11:00:00', '2027-03-28 11:30:00', N'Speaker', N'متحدث', 4, 1);
INSERT INTO [dbo].[Sessions] ([SessionID], [SpeakerID], [TitleEn], [TitleAr], [Track], [TrackNameEn], [TrackNameAr], [RoomEn], [RoomAr], [DayNumber], [StartTime], [EndTime], [StartDateTime], [EndDateTime], [RoleEn], [RoleAr], [Sorting], [IsActive])
VALUES (16, 16, N'The Smart Angio Suite with AI for Interventional Radiologists', N'جناح القسطرة الذكي المدعوم بالذكاء الاصطناعي للأشعة التداخلية', N'track-b', N'Track B – Advanced Clinical Radiology', N'المسار ب – الأشعة السريرية المتقدمة', N'Hall 2B', N'القاعة 2B', 1, N'09:00 AM', N'09:30 AM', '2027-03-28 09:00:00', '2027-03-28 09:30:00', N'Speaker', N'متحدث', 5, 1);
INSERT INTO [dbo].[Sessions] ([SessionID], [SpeakerID], [TitleEn], [TitleAr], [Track], [TrackNameEn], [TrackNameAr], [RoomEn], [RoomAr], [DayNumber], [StartTime], [EndTime], [StartDateTime], [EndDateTime], [RoleEn], [RoleAr], [Sorting], [IsActive])
VALUES (10, 10, N'Beyond Diagnosis: How AI Is Reaching Into Interventional Radiology', N'ما بعد التشخيص: كيف يصل الذكاء الاصطناعي إلى الأشعة التداخلية', N'track-b', N'Track B – Advanced Clinical Radiology', N'المسار ب – الأشعة السريرية المتقدمة', N'Hall 2B', N'القاعة 2B', 1, N'09:30 AM', N'10:00 AM', '2027-03-28 09:30:00', '2027-03-28 10:00:00', N'Speaker', N'متحدث', 6, 1);
INSERT INTO [dbo].[Sessions] ([SessionID], [SpeakerID], [TitleEn], [TitleAr], [Track], [TrackNameEn], [TrackNameAr], [RoomEn], [RoomAr], [DayNumber], [StartTime], [EndTime], [StartDateTime], [EndDateTime], [RoleEn], [RoleAr], [Sorting], [IsActive])
VALUES (33, 33, N'AI in the NICU: Linking Neonatal Imaging to Clinical Decision-Making', N'الذكاء الاصطناعي في وحدة العناية المركزة لحديثي الولادة: ربط تصوير حديثي الولادة بالقرار السريري', N'track-b', N'Track B – Advanced Clinical Radiology', N'المسار ب – الأشعة السريرية المتقدمة', N'Hall 2B', N'القاعة 2B', 1, N'10:00 AM', N'10:30 AM', '2027-03-28 10:00:00', '2027-03-28 10:30:00', N'Speaker', N'متحدث', 7, 1);
INSERT INTO [dbo].[Sessions] ([SessionID], [SpeakerID], [TitleEn], [TitleAr], [Track], [TrackNameEn], [TrackNameAr], [RoomEn], [RoomAr], [DayNumber], [StartTime], [EndTime], [StartDateTime], [EndDateTime], [RoleEn], [RoleAr], [Sorting], [IsActive])
VALUES (26, 26, N'Functional and Radiomic Biomarkers in Virtual Colonoscopy', N'المؤشرات الحيوية الوظيفية والراديومية في تنظير القولون الافتراضي', N'track-b', N'Track B – Advanced Clinical Radiology', N'المسار ب – الأشعة السريرية المتقدمة', N'Hall 2B', N'القاعة 2B', 1, N'11:00 AM', N'11:30 AM', '2027-03-28 11:00:00', '2027-03-28 11:30:00', N'Speaker', N'متحدث', 8, 1);
INSERT INTO [dbo].[Sessions] ([SessionID], [SpeakerID], [TitleEn], [TitleAr], [Track], [TrackNameEn], [TrackNameAr], [RoomEn], [RoomAr], [DayNumber], [StartTime], [EndTime], [StartDateTime], [EndDateTime], [RoleEn], [RoleAr], [Sorting], [IsActive])
VALUES (13, 13, N'Advanced Ultrasound Applications in Bone Health Assessment', N'تطبيقات الموجات فوق الصوتية المتقدمة في تقييم صحة العظام', N'track-b', N'Track B – Advanced Clinical Radiology', N'المسار ب – الأشعة السريرية المتقدمة', N'Hall 2B', N'القاعة 2B', 1, N'11:30 AM', N'12:00 PM', '2027-03-28 11:30:00', '2027-03-28 12:00:00', N'Speaker', N'متحدث', 9, 1);
INSERT INTO [dbo].[Sessions] ([SessionID], [SpeakerID], [TitleEn], [TitleAr], [Track], [TrackNameEn], [TrackNameAr], [RoomEn], [RoomAr], [DayNumber], [StartTime], [EndTime], [StartDateTime], [EndDateTime], [RoleEn], [RoleAr], [Sorting], [IsActive])
VALUES (28, 28, N'AI and the Future Challenges for Medical Imaging Education', N'الذكاء الاصطناعي والتحديات المستقبلية لتعليم التصوير الطبي', N'track-c', N'Track C – Health Innovation', N'المسار ج – الابتكار الصحي', N'Hall 3C', N'القاعة 3C', 1, N'09:00 AM', N'09:30 AM', '2027-03-28 09:00:00', '2027-03-28 09:30:00', N'Speaker', N'متحدث', 10, 1);
INSERT INTO [dbo].[Sessions] ([SessionID], [SpeakerID], [TitleEn], [TitleAr], [Track], [TrackNameEn], [TrackNameAr], [RoomEn], [RoomAr], [DayNumber], [StartTime], [EndTime], [StartDateTime], [EndDateTime], [RoleEn], [RoleAr], [Sorting], [IsActive])
VALUES (30, 30, N'Grant Writing, Publishing & Research Innovation', N'كتابة المنح والنشر والابتكار البحثي', N'track-c', N'Track C – Health Innovation', N'المسار ج – الابتكار الصحي', N'Hall 3C', N'القاعة 3C', 1, N'09:30 AM', N'10:00 AM', '2027-03-28 09:30:00', '2027-03-28 10:00:00', N'Speaker', N'متحدث', 11, 1);
INSERT INTO [dbo].[Sessions] ([SessionID], [SpeakerID], [TitleEn], [TitleAr], [Track], [TrackNameEn], [TrackNameAr], [RoomEn], [RoomAr], [DayNumber], [StartTime], [EndTime], [StartDateTime], [EndDateTime], [RoleEn], [RoleAr], [Sorting], [IsActive])
VALUES (25, 25, N'The Role of AI in Dental Imaging in Education', N'دور الذكاء الاصطناعي في تصوير الأسنان التعليمي', N'track-c', N'Track C – Health Innovation', N'المسار ج – الابتكار الصحي', N'Hall 3C', N'القاعة 3C', 1, N'10:00 AM', N'10:30 AM', '2027-03-28 10:00:00', '2027-03-28 10:30:00', N'Speaker', N'متحدث', 12, 1);
INSERT INTO [dbo].[Sessions] ([SessionID], [SpeakerID], [TitleEn], [TitleAr], [Track], [TrackNameEn], [TrackNameAr], [RoomEn], [RoomAr], [DayNumber], [StartTime], [EndTime], [StartDateTime], [EndDateTime], [RoleEn], [RoleAr], [Sorting], [IsActive])
VALUES (3, 3, N'AI vs. The Human Eye: Spotting Hidden Fractures', N'الذكاء الاصطناعي في مواجهة العين البشرية: اكتشاف الكسور الخفية', N'track-a', N'Track A – AI & Digital Technology Transformation', N'المسار أ – الذكاء الاصطناعي والتحول التقني الرقمي', N'Hall 1A', N'القاعة 1A', 2, N'11:15 AM', N'11:45 AM', '2027-03-29 11:15:00', '2027-03-29 11:45:00', N'Speaker', N'متحدث', 13, 1);
INSERT INTO [dbo].[Sessions] ([SessionID], [SpeakerID], [TitleEn], [TitleAr], [Track], [TrackNameEn], [TrackNameAr], [RoomEn], [RoomAr], [DayNumber], [StartTime], [EndTime], [StartDateTime], [EndDateTime], [RoleEn], [RoleAr], [Sorting], [IsActive])
VALUES (34, 34, N'Artificial Intelligence in MRI: Clinical Application and Emerging Trends', N'الذكاء الاصطناعي في التصوير بالرنين المغناطيسي: التطبيقات السريرية والاتجاهات الناشئة', N'track-a', N'Track A – AI & Digital Technology Transformation', N'المسار أ – الذكاء الاصطناعي والتحول التقني الرقمي', N'Hall 1A', N'القاعة 1A', 2, N'11:45 AM', N'12:15 PM', '2027-03-29 11:45:00', '2027-03-29 12:15:00', N'Speaker', N'متحدث', 14, 1);
INSERT INTO [dbo].[Sessions] ([SessionID], [SpeakerID], [TitleEn], [TitleAr], [Track], [TrackNameEn], [TrackNameAr], [RoomEn], [RoomAr], [DayNumber], [StartTime], [EndTime], [StartDateTime], [EndDateTime], [RoleEn], [RoleAr], [Sorting], [IsActive])
VALUES (11, 11, N'Radiology AI Adaptations: From Dependency to Empowerment', N'تبني الذكاء الاصطناعي في الأشعة: من التبعية إلى التمكين', N'track-a', N'Track A – AI & Digital Technology Transformation', N'المسار أ – الذكاء الاصطناعي والتحول التقني الرقمي', N'Hall 1A', N'القاعة 1A', 2, N'12:15 PM', N'12:45 PM', '2027-03-29 12:15:00', '2027-03-29 12:45:00', N'Speaker', N'متحدث', 15, 1);
INSERT INTO [dbo].[Sessions] ([SessionID], [SpeakerID], [TitleEn], [TitleAr], [Track], [TrackNameEn], [TrackNameAr], [RoomEn], [RoomAr], [DayNumber], [StartTime], [EndTime], [StartDateTime], [EndDateTime], [RoleEn], [RoleAr], [Sorting], [IsActive])
VALUES (15, 15, N'The Future of AI-Driven Ultrasound', N'مستقبل الموجات فوق الصوتية المدعومة بالذكاء الاصطناعي', N'track-b', N'Track B – Advanced Clinical Radiology', N'المسار ب – الأشعة السريرية المتقدمة', N'Hall 2B', N'القاعة 2B', 2, N'11:15 AM', N'11:45 AM', '2027-03-29 11:15:00', '2027-03-29 11:45:00', N'Speaker', N'متحدث', 16, 1);
INSERT INTO [dbo].[Sessions] ([SessionID], [SpeakerID], [TitleEn], [TitleAr], [Track], [TrackNameEn], [TrackNameAr], [RoomEn], [RoomAr], [DayNumber], [StartTime], [EndTime], [StartDateTime], [EndDateTime], [RoleEn], [RoleAr], [Sorting], [IsActive])
VALUES (35, 35, N'Artificial Intelligence in Neuroradiology', N'الذكاء الاصطناعي في الأشعة العصبية', N'track-b', N'Track B – Advanced Clinical Radiology', N'المسار ب – الأشعة السريرية المتقدمة', N'Hall 2B', N'القاعة 2B', 2, N'11:45 AM', N'12:15 PM', '2027-03-29 11:45:00', '2027-03-29 12:15:00', N'Speaker', N'متحدث', 17, 1);
INSERT INTO [dbo].[Sessions] ([SessionID], [SpeakerID], [TitleEn], [TitleAr], [Track], [TrackNameEn], [TrackNameAr], [RoomEn], [RoomAr], [DayNumber], [StartTime], [EndTime], [StartDateTime], [EndDateTime], [RoleEn], [RoleAr], [Sorting], [IsActive])
VALUES (22, 22, N'Updates in Emergency Ultrasound', N'مستجدات الموجات فوق الصوتية في حالات الطوارئ', N'track-b', N'Track B – Advanced Clinical Radiology', N'المسار ب – الأشعة السريرية المتقدمة', N'Hall 2B', N'القاعة 2B', 2, N'12:15 PM', N'12:45 PM', '2027-03-29 12:15:00', '2027-03-29 12:45:00', N'Speaker', N'متحدث', 18, 1);
INSERT INTO [dbo].[Sessions] ([SessionID], [SpeakerID], [TitleEn], [TitleAr], [Track], [TrackNameEn], [TrackNameAr], [RoomEn], [RoomAr], [DayNumber], [StartTime], [EndTime], [StartDateTime], [EndDateTime], [RoleEn], [RoleAr], [Sorting], [IsActive])
VALUES (24, 24, N'Evaluation of the Face Validity of a Smart MRI Simulator', N'تقييم الصدق الظاهري لمحاكي الرنين المغناطيسي الذكي', N'track-c', N'Track C – Health Innovation', N'المسار ج – الابتكار الصحي', N'Hall 3C', N'القاعة 3C', 2, N'11:15 AM', N'11:45 AM', '2027-03-29 11:15:00', '2027-03-29 11:45:00', N'Speaker', N'متحدث', 19, 1);
INSERT INTO [dbo].[Sessions] ([SessionID], [SpeakerID], [TitleEn], [TitleAr], [Track], [TrackNameEn], [TrackNameAr], [RoomEn], [RoomAr], [DayNumber], [StartTime], [EndTime], [StartDateTime], [EndDateTime], [RoleEn], [RoleAr], [Sorting], [IsActive])
VALUES (36, 36, N'Title to be announced', N'سيُعلن عنوان المحاضرة لاحقًا', N'track-c', N'Track C – Health Innovation', N'المسار ج – الابتكار الصحي', N'Hall 3C', N'القاعة 3C', 2, N'11:45 AM', N'12:15 PM', '2027-03-29 11:45:00', '2027-03-29 12:15:00', N'Speaker', N'متحدث', 20, 1);
INSERT INTO [dbo].[Sessions] ([SessionID], [SpeakerID], [TitleEn], [TitleAr], [Track], [TrackNameEn], [TrackNameAr], [RoomEn], [RoomAr], [DayNumber], [StartTime], [EndTime], [StartDateTime], [EndDateTime], [RoleEn], [RoleAr], [Sorting], [IsActive])
VALUES (23, 23, N'Multi-Modal MRI Post-Processing for AI-Driven Prediction of Multiple Sclerosis Progression', N'طريقة معالجة الرنين المغناطيسي متعدد الوسائط للتنبؤ بتطور التصلب المتعدد بالذكاء الاصطناعي', N'track-c', N'Track C – Health Innovation', N'المسار ج – الابتكار الصحي', N'Hall 3C', N'القاعة 3C', 2, N'12:15 PM', N'12:45 PM', '2027-03-29 12:15:00', '2027-03-29 12:45:00', N'Speaker', N'متحدث', 21, 1);
SET IDENTITY_INSERT [dbo].[Sessions] OFF;
GO

-- ----------------------------------------------------------------------------
-- 7. Password Reset Tokens Table
-- ----------------------------------------------------------------------------
CREATE TABLE [dbo].[PasswordResetTokens] (
    [TokenID]          INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    [AttendeeID]       INT NOT NULL,
    [Email]            VARCHAR(100) NOT NULL,
    [ResetToken]       VARCHAR(100) NOT NULL UNIQUE,
    [ExpiresAtUtc]     DATETIME2 NOT NULL,
    [IsUsed]           BIT NOT NULL CONSTRAINT DF_PasswordResetTokens_IsUsed DEFAULT 0,
    [UsedAtUtc]        DATETIME2 NULL,
    [RequestIpAddress] VARCHAR(45) NULL,
    [CreatedAtUtc]     DATETIME2 NOT NULL CONSTRAINT DF_PasswordResetTokens_CreatedAtUtc DEFAULT SYSUTCDATETIME(),
    
    CONSTRAINT FK_PasswordResetTokens_Attendees FOREIGN KEY ([AttendeeID])
        REFERENCES [dbo].[Attendees]([AttendeeID])
        ON DELETE CASCADE
);

CREATE INDEX IX_PasswordResetTokens_Token ON [dbo].[PasswordResetTokens]([ResetToken], [IsUsed], [ExpiresAtUtc]);
CREATE INDEX IX_PasswordResetTokens_Email ON [dbo].[PasswordResetTokens]([Email]);
GO

-- ----------------------------------------------------------------------------
-- 8. Booths Table (15 Sponsor Booths & 30 Research Screens)
-- ----------------------------------------------------------------------------
CREATE TABLE [dbo].[Booths] (
    [BoothID]             INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    [BoothCode]           VARCHAR(10) NOT NULL UNIQUE,
    [NameEn]              NVARCHAR(150) NOT NULL,
    [NameAr]              NVARCHAR(150) NOT NULL,
    [OrganizationEn]      NVARCHAR(200) NOT NULL,
    [OrganizationAr]      NVARCHAR(200) NOT NULL,
    [Type]                VARCHAR(50) NOT NULL, -- 'SponsorBooth' or 'ResearchScreen'
    [HallEn]              NVARCHAR(100) NOT NULL, -- 'Sponsor Hall' or 'Research Screen Hall'
    [HallAr]              NVARCHAR(100) NOT NULL,
    [CategoriesEn]        NVARCHAR(500) NOT NULL,
    [CategoriesAr]        NVARCHAR(500) NOT NULL,
    [ProjectedAvgMinutes] INT NOT NULL CONSTRAINT DF_Booths_ProjectedAvgMinutes DEFAULT 5,
    [X]                   INT NOT NULL DEFAULT 0,
    [Y]                   INT NOT NULL DEFAULT 0,
    [CooldownMinutes]     INT NOT NULL DEFAULT 5,
    [LastScannedAtUtc]    DATETIME2 NULL,
    [IsActive]            BIT NOT NULL DEFAULT 1
);

CREATE INDEX IX_Booths_Code ON [dbo].[Booths]([BoothCode]);
CREATE INDEX IX_Booths_Type ON [dbo].[Booths]([Type]);
GO

-- ----------------------------------------------------------------------------
-- 9. Survey Responses Table
-- ----------------------------------------------------------------------------
CREATE TABLE [dbo].[SurveyResponses] (
    [ResponseID]        INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    [AttendeeID]        INT NULL,
    [UserEmail]         VARCHAR(100) NOT NULL,
    [Interests]         NVARCHAR(MAX) NOT NULL,
    [BoothTypes]        NVARCHAR(MAX) NOT NULL,
    [Goals]             NVARCHAR(MAX) NOT NULL,
    [BoothCount]        INT NOT NULL DEFAULT 5,
    [RecommendedBooths] NVARCHAR(MAX) NOT NULL, -- JSON array of booth codes e.g. ["S1","S4","R6","R12","R18"]
    [Language]          VARCHAR(10) NOT NULL DEFAULT 'en',
    [SubmittedAtUtc]    DATETIME2 NOT NULL CONSTRAINT DF_SurveyResponses_SubmittedAtUtc DEFAULT SYSUTCDATETIME(),

    CONSTRAINT FK_SurveyResponses_Attendees FOREIGN KEY ([AttendeeID])
        REFERENCES [dbo].[Attendees]([AttendeeID])
        ON DELETE SET NULL
);

CREATE INDEX IX_SurveyResponses_Email ON [dbo].[SurveyResponses]([UserEmail], [SubmittedAtUtc]);
GO

-- ----------------------------------------------------------------------------
-- 10. Booth Visits Table (NFC Tap & Check-in Scans)
-- ----------------------------------------------------------------------------
CREATE TABLE [dbo].[BoothVisits] (
    [VisitID]             BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    [AttendeeID]          INT NULL,
    [UserEmail]           VARCHAR(100) NOT NULL,
    [BoothCode]           VARCHAR(10) NOT NULL,
    [BoothType]           VARCHAR(50) NOT NULL DEFAULT 'SponsorBooth',
    [BoothName]           NVARCHAR(200) NOT NULL DEFAULT '',
    [ProjectedAvgMinutes] INT NOT NULL DEFAULT 5,
    [StartedAtUtc]        DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    [CompletedAtUtc]      DATETIME2 NULL,
    [Status]              VARCHAR(20) NOT NULL DEFAULT 'Active',
    [UserIp]              VARCHAR(45) NULL,
    [VisitedAtUtc]        DATETIME2 NOT NULL CONSTRAINT DF_BoothVisits_VisitedAtUtc DEFAULT SYSUTCDATETIME(),

    CONSTRAINT FK_BoothVisits_Attendees FOREIGN KEY ([AttendeeID])
        REFERENCES [dbo].[Attendees]([AttendeeID])
        ON DELETE SET NULL
);

CREATE INDEX IX_BoothVisits_EmailCode ON [dbo].[BoothVisits]([UserEmail], [BoothCode]);
GO

-- ----------------------------------------------------------------------------
-- 11. Seed 15 Sponsor Booths & 30 Research Screens into dbo.Booths
-- ----------------------------------------------------------------------------
INSERT INTO [dbo].[Booths] ([BoothCode], [NameEn], [NameAr], [OrganizationEn], [OrganizationAr], [Type], [HallEn], [HallAr], [CategoriesEn], [CategoriesAr], [X], [Y])
VALUES
('S1', N'Sponsor Booth S1', N'جناح الراعي S1', N'AI Imaging Sponsor', N'راعي الذكاء الاصطناعي والتصوير', 'SponsorBooth', N'Sponsor Hall', N'قاعة الرعاة', N'AI & Digital Technology, Medical Imaging & Radiology, AI Companies, New Technology', N'الذكاء الاصطناعي والتقنية الرقمية, التصوير الطبي والأشعة, شركات الذكاء الاصطناعي, تقنيات جديدة', 755, 195),
('S2', N'Sponsor Booth S2', N'جناح الراعي S2', N'Radiology Technology Sponsor', N'راعي تقنيات الأشعة', 'SponsorBooth', N'Sponsor Hall', N'قاعة الرعاة', N'Medical Imaging & Radiology, Healthcare Technology, Medical Imaging Companies, Products', N'التصوير الطبي والأشعة, تقنية الرعاية الصحية, شركات التصوير الطبي, منتجات وخدمات', 755, 235),
('S3', N'Sponsor Booth S3', N'جناح الراعي S3', N'Healthcare Innovation Sponsor', N'راعي الابتكار الصحي', 'SponsorBooth', N'Sponsor Hall', N'قاعة الرعاة', N'Health Innovation, Healthcare Technology, Healthcare Organizations, Healthcare Solutions', N'الابتكار الصحي, تقنية الرعاية الصحية, المنظمات الصحية, حلول الرعاية الصحية', 755, 275),
('S4', N'Sponsor Booth S4', N'جناح الراعي S4', N'AI Solutions Sponsor', N'راعي حلول الذكاء الاصطناعي', 'SponsorBooth', N'Sponsor Hall', N'قاعة الرعاة', N'AI & Digital Technology, AI Companies, Healthcare Technology, New Technology', N'الذكاء الاصطناعي والتقنية الرقمية, شركات الذكاء الاصطناعي, تقنية الرعاية الصحية, تقنيات جديدة', 755, 315),
('S5', N'Sponsor Booth S5', N'جناح الراعي S5', N'Medical Imaging Sponsor', N'راعي التصوير الطبي', 'SponsorBooth', N'Sponsor Hall', N'قاعة الرعاة', N'Medical Imaging & Radiology, Medical Imaging Companies, Products, New Technology', N'التصوير الطبي والأشعة, شركات التصوير الطبي, منتجات وخدمات, تقنيات جديدة', 755, 355),
('S6', N'Sponsor Booth S6', N'جناح الراعي S6', N'University Partner', N'الشريك الأكاديمي والجامعي', 'SponsorBooth', N'Sponsor Hall', N'قاعة الرعاة', N'Research & Education, Universities & Colleges, Research, Networking', N'البحث والتعليم, الجامعات والكليات, أبحاث سريرية, تواصل مهني', 755, 395),
('S7', N'Sponsor Booth S7', N'جناح الراعي S7', N'Health Organization Partner', N'شريك المنظمات الصحية', 'SponsorBooth', N'Sponsor Hall', N'قاعة الرعاة', N'Health Innovation, Healthcare Organizations, Healthcare Solutions, Networking', N'الابتكار الصحي, المنظمات الصحية, حلول الرعاية الصحية, تواصل مهني', 755, 435),
('S8', N'Sponsor Booth S8', N'جناح الراعي S8', N'Medical Technology Sponsor', N'راعي التقنيات الطبية المتقدمة', 'SponsorBooth', N'Sponsor Hall', N'قاعة الرعاة', N'Healthcare Technology, Medical Imaging & Radiology, Medical Imaging Companies, Products', N'تقنية الرعاية الصحية, التصوير الطبي والأشعة, شركات التصوير الطبي, منتجات وخدمات', 920, 115),
('S9', N'Sponsor Booth S9', N'جناح الراعي S9', N'AI Healthcare Sponsor', N'راعي الذكاء الاصطناعي الصحي', 'SponsorBooth', N'Sponsor Hall', N'قاعة الرعاة', N'AI & Digital Technology, Health Innovation, AI Companies, Healthcare Solutions', N'الذكاء الاصطناعي والتقنية الرقمية, الابتكار الصحي, شركات الذكاء الاصطناعي, حلول الرعاية الصحية', 920, 155),
('S10', N'Sponsor Booth S10', N'جناح الراعي S10', N'Startup Sponsor', N'راعي الشركات الناشئة والريادة', 'SponsorBooth', N'Sponsor Hall', N'قاعة الرعاة', N'Startups & Innovation, Startups, Innovation, Networking', N'الشركات الناشئة والابتكار, الشركات الناشئة, ابتكار وتقنيات واعدة, تواصل مهني', 920, 195),
('S11', N'Sponsor Booth S11', N'جناح الراعي S11', N'Digital Health Sponsor', N'راعي الصحة الرقمية', 'SponsorBooth', N'Sponsor Hall', N'قاعة الرعاة', N'AI & Digital Technology, Health Innovation, Healthcare Technology, New Technology', N'الذكاء الاصطناعي والتقنية الرقمية, الابتكار الصحي, تقنية الرعاية الصحية, تقنيات جديدة', 920, 235),
('S12', N'Sponsor Booth S12', N'جناح الراعي S12', N'Research Partner', N'الشريك البحثي الوطني', 'SponsorBooth', N'Sponsor Hall', N'قاعة الرعاة', N'Research & Education, Universities & Colleges, Research, Networking', N'البحث والتعليم, الجامعات والكليات, أبحاث سريرية, تواصل مهني', 920, 275),
('S13', N'Sponsor Booth S13', N'جناح الراعي S13', N'Clinical Technology Sponsor', N'راعي التقنيات السريرية', 'SponsorBooth', N'Sponsor Hall', N'قاعة الرعاة', N'Medical Imaging & Radiology, Healthcare Organizations, Healthcare Solutions, Products', N'التصوير الطبي والأشعة, المنظمات الصحية, حلول الرعاية الصحية, منتجات وخدمات', 920, 315),
('S14', N'Sponsor Booth S14', N'جناح الراعي S14', N'Innovation Sponsor', N'راعي الابتكار المستقبلي', 'SponsorBooth', N'Sponsor Hall', N'قاعة الرعاة', N'Startups & Innovation, Health Innovation, Innovation, New Technology', N'الشركات الناشئة والابتكار, الابتكار الصحي, ابتكار وتقنيات واعدة, تقنيات جديدة', 920, 355),
('S15', N'Sponsor Booth S15', N'جناح الراعي S15', N'AI Research Sponsor', N'راعي أبحاث الذكاء الاصطناعي', 'SponsorBooth', N'Sponsor Hall', N'قاعة الرعاة', N'AI & Digital Technology, Research & Education, AI Companies, Research', N'الذكاء الاصطناعي والتقنية الرقمية, البحث والتعليم, شركات الذكاء الاصطناعي, أبحاث سريرية', 920, 395);

DECLARE @r_init INT = 1;
DECLARE @x_init INT, @y_init INT;
DECLARE @catEn_init NVARCHAR(500), @catAr_init NVARCHAR(500);

WHILE @r_init <= 30
BEGIN
    IF @r_init <= 12
    BEGIN
        SET @x_init = 90 + (@r_init - 1) * 50;
        SET @y_init = 35;
    END
    ELSE IF @r_init <= 18
    BEGIN
        SET @x_init = 35;
        SET @y_init = 70 + (@r_init - 13) * 28;
    END
    ELSE
    BEGIN
        SET @x_init = 90 + (@r_init - 19) * 50;
        SET @y_init = 220;
    END

    IF (@r_init % 6) = 1
    BEGIN
        SET @catEn_init = N'AI & Digital Technology, Research & Education, Research Displays, Research';
        SET @catAr_init = N'الذكاء الاصطناعي والتقنية الرقمية, البحث والتعليم, منصات عرض الأبحاث, أبحاث سريرية';
    END
    ELSE IF (@r_init % 6) = 2
    BEGIN
        SET @catEn_init = N'Medical Imaging & Radiology, Research & Education, Research Displays, Research';
        SET @catAr_init = N'التصوير الطبي والأشعة, البحث والتعليم, منصات عرض الأبحاث, أبحاث سريرية';
    END
    ELSE IF (@r_init % 6) = 3
    BEGIN
        SET @catEn_init = N'Health Innovation, Research & Education, Research Displays, Research';
        SET @catAr_init = N'الابتكار الصحي, البحث والتعليم, منصات عرض الأبحاث, أبحاث سريرية';
    END
    ELSE IF (@r_init % 6) = 4
    BEGIN
        SET @catEn_init = N'AI & Digital Technology, Medical Imaging & Radiology, Research Displays, New Technology';
        SET @catAr_init = N'الذكاء الاصطناعي والتقنية الرقمية, التصوير الطبي والأشعة, منصات عرض الأبحاث, تقنيات جديدة';
    END
    ELSE IF (@r_init % 6) = 5
    BEGIN
        SET @catEn_init = N'Healthcare Technology, Health Innovation, Research Displays, Healthcare Solutions';
        SET @catAr_init = N'تقنية الرعاية الصحية, الابتكار الصحي, منصات عرض الأبحاث, حلول الرعاية الصحية';
    END
    ELSE
    BEGIN
        SET @catEn_init = N'AI & Digital Technology, Research & Education, Research Displays, New Technology';
        SET @catAr_init = N'الذكاء الاصطناعي والتقنية الرقمية, البحث والتعليم, منصات عرض الأبحاث, تقنيات جديدة';
    END

    INSERT INTO [dbo].[Booths] ([BoothCode], [NameEn], [NameAr], [OrganizationEn], [OrganizationAr], [Type], [HallEn], [HallAr], [CategoriesEn], [CategoriesAr], [X], [Y])
    VALUES (
        'R' + CAST(@r_init AS VARCHAR(5)),
        N'Research Screen R' + CAST(@r_init AS NVARCHAR(5)),
        N'شاشة البحث R' + CAST(@r_init AS NVARCHAR(5)),
        N'Research Project ' + CAST(@r_init AS NVARCHAR(5)),
        N'مشروع بحثي ' + CAST(@r_init AS NVARCHAR(5)),
        'ResearchScreen',
        N'Research Screen Hall',
        N'قاعة العروض البحثية',
        @catEn_init,
        @catAr_init,
        @x_init,
        @y_init
    );

    SET @r_init = @r_init + 1;
END
GO



