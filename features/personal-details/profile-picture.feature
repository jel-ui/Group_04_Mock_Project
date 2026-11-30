@personalDetails @profile-picture
Feature: Profile Picture
  As an HR Admin
  I want to update an employee profile picture
  So that the employee profile shows an accepted image

  Background:
    Given I am logged in and on the Personal Details page of employee "56414"

  @validation @ED_003
  Scenario: ED_003 - Require a file when saving a profile picture
    When I open the profile picture editor
    And I save the profile picture
    Then the profile picture shows the "Required" error

  @positive @boundary
  Scenario Outline: <TC ID> - Accept a valid profile picture (<Case>)
    When I open the profile picture editor
    And I upload the profile picture "<File>"
    And I save the profile picture
    Then the message "Successfully Updated" is shown
    And the saved profile picture remains after reload

    @ED_004
    Examples:
      | TC ID | Case                           | File                 |
      | ED_004 | recommended 200 x 200 JPG      | ED04_200x200.jpg     |

    @ED_005
    Examples:
      | TC ID | Case                           | File                 |
      | ED_005 | JPG with 800 x 1422 dimensions | ED05_800x1422.jpg    |

    @ED_006
    Examples:
      | TC ID | Case                           | File                 |
      | ED_006 | JPG below 1 MB                 | ED06_under_1MB.jpg   |

    @ED_007
    Examples:
      | TC ID | Case                           | File                 |
      | ED_007 | JPG exactly 1 MB               | ED07_exact_1MB.jpg   |

    @ED_009
    Examples:
      | TC ID | Case                           | File                 |
      | ED_009 | PNG below 1 MB                 | ED09_under_1MB.png   |

    @ED_010
    Examples:
      | TC ID | Case                           | File                 |
      | ED_010 | PNG exactly 1 MB               | ED10_exact_1MB.png   |

    @ED_012
    Examples:
      | TC ID | Case                           | File                 |
      | ED_012 | GIF below 1 MB                 | ED12_under_1MB.gif   |

    @ED_013
    Examples:
      | TC ID | Case                           | File                 |
      | ED_013 | GIF exactly 1 MB               | ED13_exact_1MB.gif   |

  @validation
  Scenario Outline: <TC ID> - Reject an invalid profile picture (<Case>)
    When I open the profile picture editor
    And I upload the profile picture "<File>"
    And I save the profile picture
    Then the profile picture shows the "<Message>" error

    @ED_008
    Examples:
      | TC ID | Case                            | File                  | Message                  |
      | ED_008 | JPG larger than 1 MB            | ED08_over_1MB.jpg     | Attachment Size Exceeded |

    @ED_011
    Examples:
      | TC ID | Case                            | File                  | Message                  |
      | ED_011 | PNG larger than 1 MB            | ED11_over_1MB.png     | Attachment Size Exceeded |

    @ED_014
    Examples:
      | TC ID | Case                            | File                  | Message                  |
      | ED_014 | GIF larger than 1 MB            | ED14_over_1MB.gif     | Attachment Size Exceeded |

    @ED_015
    Examples:
      | TC ID | Case                            | File                  | Message                  |
      | ED_015 | PDF instead of an image         | ED15_document.pdf     | File type not allowed    |

    @ED_016
    Examples:
      | TC ID | Case                            | File                  | Message                  |
      | ED_016 | TXT instead of an image         | ED16_invalid.txt      | File type not allowed    |

    @ED_017
    Examples:
      | TC ID | Case                            | File                  | Message                  |
      | ED_017 | SVG instead of an image         | ED17_invalid.svg      | File type not allowed    |

    @ED_018
    Examples:
      | TC ID | Case                            | File                  | Message                  |
      | ED_018 | BMP instead of a supported image | ED18_invalid.bmp     | File type not allowed    |

  @validation @ED_019
  Scenario: ED_019 - Reject text content renamed to JPG
    When I open the profile picture editor
    And I upload the text file with a JPG filename
    And I save the profile picture
    Then the profile picture shows the "File type not allowed" error
